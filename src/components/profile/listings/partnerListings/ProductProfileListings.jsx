import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import ProductDetailsModal from "../../../partners/retail/details/ProductDetailsModal";


import {
    collection,
    getDocs,
    limit,
    orderBy,
    query,
    startAfter,
    Timestamp,
    where,
} from "firebase/firestore";

import {
    ShoppingBag,
    LoaderCircle,
    Search,
    Tag,
    Package,
    X,
} from "lucide-react";

import { db } from "../../../../firebase";
import {
    getProfileListingsCacheKey,
    readProfileListingsCache,
    saveProfileListingsCache,
} from "../../../../utils/cache/profileListingsCache";
import ProductCard, {
    getProductPricing,
} from "../../../partners/retail/cards/ProductCard";

const PAGE_SIZE = 8;

const buildQuery = (
    profileUid,
    cursor = null,
    loadAll = false
) => {
    const constraints = [
        where("partnerUid", "==", profileUid),
        where("partnerType", "==", "retail"),
        where("listingKind", "==", "partner"),
        where("status", "==", "approved"),
        where("expiresAt", ">", Timestamp.now()),
        where("createdAt", ">=", Timestamp.fromMillis(0)),

        orderBy("createdAt", "desc"),
        orderBy("expiresAt", "asc"),
    ];

    if (cursor) {
        constraints.push(
            startAfter(cursor)
        );
    }

    if (!loadAll) {
        constraints.push(
            limit(PAGE_SIZE)
        );
    }

    return query(
        collection(db, "listings"),
        ...constraints
    );
};

const normalizeText = (value) =>
    String(value || "")
        .toLocaleLowerCase("uk-UA")
        .trim()
        .replace(/\s+/g, " ");

const getTime = (value) => {
    if (!value) return 0;

    if (typeof value.toMillis === "function") {
        return value.toMillis();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? 0
        : date.getTime();
};

const selectClass =
    "w-full min-w-0 rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-secondary outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/20";

const labelClass =
    "mb-1.5 block text-[11px] font-semibold text-tertiary";

export default function ProductProfileListings({
    profileUid,
}) {
    const [selectedListing, setSelectedListing] =
        useState(null);

    const [listings, setListings] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    // Пошук та фільтрація

    const [search, setSearch] = useState("");

    const [selectedCategory, setSelectedCategory] =
        useState("");

    const [selectedCondition, setSelectedCondition] =
        useState("");

    const [selectedDiscount, setSelectedDiscount] =
        useState("");
    const [selectedWholesale, setSelectedWholesale] =
        useState(false);
    const [sortOrder, setSortOrder] =
        useState("newest");

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);
    const [hasMoreProducts, setHasMoreProducts] =
        useState(false);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [loadMoreError, setLoadMoreError] =
        useState("");

    const [showAllFilters, setShowAllFilters] =
        useState(false);

    const sessionRef = useRef(null);

    const cacheKey = getProfileListingsCacheKey(
        profileUid,
        "retail"
    );
    // Завантаження товарів магазину


    const loadListings = useCallback(async (
        session,
        loadAll = false,
        initial = false
    ) => {
        if (
            !session ||
            sessionRef.current !== session ||
            session.loading
        ) {
            return false;
        }

        if (!session.hasMore) return true;

        session.loading = true;

        if (initial) {
            setLoading(true);
            setError("");
        } else {
            setLoadingMore(true);
            setLoadMoreError("");
        }

        const isCurrentSession = () =>
            sessionRef.current === session;

        try {
            const snapshot = await getDocs(
                buildQuery(
                    session.profileUid,
                    session.cursor,
                    loadAll
                )
            );

            if (!isCurrentSession()) {
                return false;
            }

            const items = snapshot.docs.map(
                (document) => ({
                    ...document.data(),
                    id: document.id,
                })
            );

            // Об'єднуємо товари без дублікатів

            const uniqueListings = new Map(
                session.items.map((listing) => [
                    listing.id,
                    listing,
                ])
            );

            items.forEach((listing) => {
                uniqueListings.set(
                    listing.id,
                    listing
                );
            });

            // Прибираємо товари, термін яких завершився

            session.items = [
                ...uniqueListings.values(),
            ].filter(
                (listing) =>
                    listing.status === "approved" &&
                    getTime(listing.expiresAt) > Date.now()
            );

            // Зберігаємо курсор пагінації

            if (snapshot.docs.length > 0) {
                session.cursor =
                    snapshot.docs[
                    snapshot.docs.length - 1
                    ];
            }

            session.hasMore =
                !loadAll &&
                snapshot.size === PAGE_SIZE;

            // Дозавантаження не продовжує
            // загальний термін дії кешу

            if (!session.loadedAt) {
                session.loadedAt = Date.now();
            }

            setListings(session.items);

            setHasMoreProducts(session.hasMore);

            // Кешуємо всі завантажені товари

            saveProfileListingsCache(
                session.cacheKey,
                {
                    listings: session.items,
                    lastDoc: session.cursor,
                    hasMore: session.hasMore,
                    loadedAt: session.loadedAt,
                }
            );

            return true;

        } catch (error) {
            if (!isCurrentSession()) {
                return false;
            }

            console.error(
                "Помилка завантаження товарів:",
                error
            );

            if (initial) {
                setError(
                    "Не вдалося завантажити товари магазину."
                );
            } else {
                setLoadMoreError(
                    "Не вдалося завантажити решту товарів."
                );
            }

            return false;

        } finally {
            session.loading = false;

            if (isCurrentSession()) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }, []);


    // Початкове завантаження магазину

    useEffect(() => {
        sessionRef.current = null;

        setListings([]);
        setLoading(true);
        setLoadingMore(false);
        setHasMoreProducts(false);
        setLoadMoreError("");
        setError("");
        setSelectedListing(null);

        setSearch("");
        setSelectedCategory("");
        setSelectedCondition("");
        setSelectedDiscount("");
        setSelectedWholesale(false);
        setSortOrder("newest");
        setVisibleCount(PAGE_SIZE);
        setShowAllFilters(false);

        if (!profileUid) {
            setLoading(false);
            return;
        }

        // Перевіряємо кеш каталогу

        const cached =
            readProfileListingsCache(cacheKey);

        const session = {
            profileUid,
            cacheKey,

            items: cached?.listings || [],

            cursor: cached?.lastDoc || null,

            hasMore: cached?.hasMore ?? true,

            loadedAt: cached?.loadedAt || 0,

            loading: false,
        };

        sessionRef.current = session;

        if (cached) {
            setListings(session.items);

            setHasMoreProducts(session.hasMore);

            setLoading(false);
        } else {
            // Завантажуємо перші 8 товарів

            loadListings(session, false, true);
        }

        return () => {
            sessionRef.current = null;
        };

    }, [profileUid, cacheKey, loadListings]);
    const needsAllListings = Boolean(
        search.trim() ||
        selectedCategory ||
        selectedCondition ||
        selectedDiscount ||
        selectedWholesale ||
        sortOrder !== "newest" ||
        showAllFilters
    );

    // Дозавантаження всього каталогу
    // для коректного пошуку та фільтрації

    useEffect(() => {
        if (
            !needsAllListings ||
            !hasMoreProducts ||
            loading ||
            loadingMore ||
            error ||
            loadMoreError
        ) {
            return;
        }

        const timeout = setTimeout(() => {
            loadListings(
                sessionRef.current,
                true
            );
        }, 400);

        return () => clearTimeout(timeout);

    }, [
        needsAllListings,
        hasMoreProducts,
        loading,
        loadingMore,
        error,
        loadMoreError,
        search,
        loadListings,
    ]);
    // Формування категорій магазину
    // Перевірка наявності оптової ціни

    const hasWholesalePrice = (listing) =>
        Number.isSafeInteger(
            listing.product?.wholesalePriceCents
        ) &&
        listing.product.wholesalePriceCents > 0;
    const categories = useMemo(() => {
        const uniqueCategories = new Map();

        const sortedListings = [...listings].sort(
            (a, b) =>
                getTime(b.updatedAt || b.createdAt) -
                getTime(a.updatedAt || a.createdAt)
        );

        sortedListings.forEach((listing) => {
            const product = listing.product || {};

            if (
                typeof product.categoryId !== "string" ||
                typeof product.categoryName !== "string" ||
                !product.categoryName.trim()
            ) {
                return;
            }

            if (!uniqueCategories.has(product.categoryId)) {
                uniqueCategories.set(
                    product.categoryId,
                    {
                        id: product.categoryId,
                        name: product.categoryName,
                    }
                );
            }
        });

        return [...uniqueCategories.values()].sort(
            (a, b) =>
                a.name.localeCompare(b.name, "uk")
        );
    }, [listings]);

    // Пошук, фільтрація та сортування
    // Доступність додаткових фільтрів

    const availableFilters = useMemo(() => {
        return {
            hasDiscount: listings.some(
                (listing) =>
                    getProductPricing(listing).hasDiscount
            ),

            hasWholesale: listings.some(
                hasWholesalePrice
            ),

            hasNew: listings.some(
                (listing) =>
                    listing.product?.condition === "new"
            ),

            hasUsed: listings.some(
                (listing) =>
                    listing.product?.condition === "used"
            ),
        };
    }, [listings]);
    const filteredListings = useMemo(() => {
        const searchWords = normalizeText(search)
            .split(" ")
            .filter(Boolean);

        const result = listings.filter((listing) => {
            const product = listing.product || {};

            // Пошук

            if (searchWords.length > 0) {
                const attributes = Array.isArray(
                    product.attributes
                )
                    ? product.attributes
                        .map(
                            (attribute) =>
                                `${attribute?.name || ""} ${attribute?.value || ""}`
                        )
                        .join(" ")
                    : "";

                const searchableText = normalizeText(
                    [
                        listing.title || "",
                        listing.comment || "",
                        product.categoryName || "",
                        attributes,
                    ].join(" ")
                );

                const matchesSearch = searchWords.every(
                    (word) =>
                        searchableText.includes(word)
                );

                if (!matchesSearch) {
                    return false;
                }
            }

            // Категорія

            if (
                selectedCategory &&
                product.categoryId !== selectedCategory
            ) {
                return false;
            }

            // Стан товару

            if (
                selectedCondition &&
                product.condition !== selectedCondition
            ) {
                return false;
            }


            // Акційні товари

            if (
                selectedDiscount === "discount" &&
                !getProductPricing(listing).hasDiscount
            ) {
                return false;
            }

            // Оптові товари

            if (
                selectedWholesale &&
                !hasWholesalePrice(listing)
            ) {
                return false;
            }

            return true;
        });

        // Сортування

        result.sort((a, b) => {
            if (sortOrder === "newest") {
                return (
                    getTime(b.createdAt) -
                    getTime(a.createdAt)
                );
            }

            const priceA =
                getProductPricing(a).finalPriceCents;

            const priceB =
                getProductPricing(b).finalPriceCents;

            if (priceA === null && priceB === null) {
                return 0;
            }

            if (priceA === null) return 1;

            if (priceB === null) return -1;

            return sortOrder === "price_asc"
                ? priceA - priceB
                : priceB - priceA;
        });

        return result;

    }, [
        listings,
        search,
        selectedCategory,
        selectedCondition,
        selectedDiscount,
        selectedWholesale,
        sortOrder,
    ]);

    // Локальна пагінація

    const visibleListings = useMemo(() => {
        return filteredListings.slice(
            0,
            visibleCount
        );
    }, [filteredListings, visibleCount]);

    const hasMore =
        visibleCount < filteredListings.length ||
        hasMoreProducts;

    const hasActiveFilters = Boolean(
        search.trim() ||
        selectedCategory ||
        selectedCondition ||
        selectedDiscount ||
        selectedWholesale ||
        sortOrder !== "newest"
    );

    const handleFilterChange = (setter, value) => {
        setter(value);
        setVisibleCount(PAGE_SIZE);
    };

    const resetFilters = () => {
        setSearch("");
        setSelectedCategory("");
        setSelectedCondition("");
        setSelectedDiscount("");
        setSelectedWholesale(false);
        setSortOrder("newest");
        setVisibleCount(PAGE_SIZE);
    };

    const loadMore = async () => {
        if (
            loading ||
            loadingMore ||
            sessionRef.current?.loading
        ) {
            return;
        }

        // Якщо наступні товари вже є в кеші,
        // просто показуємо їх

        if (
            visibleCount < filteredListings.length
        ) {
            setVisibleCount(
                (current) => current + PAGE_SIZE
            );

            return;
        }

        if (!hasMoreProducts) return;

        const session = sessionRef.current;

        const success = await loadListings(
            session
        );

        if (
            success &&
            sessionRef.current === session
        ) {
            setVisibleCount(
                (current) => current + PAGE_SIZE
            );
        }
    };

    const openProduct = (listing) => {
        setSelectedListing(listing);
    };

    return (
        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-7">

            {/* Заголовок */}

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-2">

                    <ShoppingBag
                        size={21}
                        className="shrink-0 text-accent"
                    />

                    <h2 className="text-base font-semibold text-primary sm:text-lg">

                        Товари магазину

                    </h2>

                </div>

                {!loading && !error && (
                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-accent/10 dark:text-accent dark:ring-1 dark:ring-inset dark:ring-accent/30">

                        {hasMoreProducts
                            ? `Завантажено: ${listings.length}+`
                            : `Знайдено: ${filteredListings.length}`
                        }

                    </span>
                )}

            </div>

            {/* Пошук та фільтри */}

            {!loading && !error && listings.length > 0 && (
                <div className="mb-5 rounded-2xl border border-border bg-muted/70 p-3 sm:p-4">

                    {/* Пошук */}

                    <div className="relative">

                        <Search
                            size={18}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary"
                        />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                handleFilterChange(
                                    setSearch,
                                    event.target.value
                                )
                            }
                            placeholder="Пошук товарів..."
                            aria-label="Пошук товарів"
                            className="w-full min-w-0 rounded-xl border border-border bg-input py-3 pl-10 pr-10 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/20"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() =>
                                    handleFilterChange(
                                        setSearch,
                                        ""
                                    )
                                }
                                aria-label="Очистити пошук"
                                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md p-1 text-tertiary transition hover:bg-hover hover:text-secondary"
                            >
                                <X size={16} />
                            </button>
                        )}

                    </div>

                    {/* Фільтри */}

                    {/* Фільтри */}
                    {hasMoreProducts && !needsAllListings && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                            <p className="text-[11px] text-tertiary">
                                Доступні фільтри завантажених товарів
                            </p>

                            <button
                                type="button"
                                onClick={() => setShowAllFilters(true)}
                                className="rounded-lg border border-accent-border bg-accent-soft px-3 py-2 text-xs font-semibold text-accent transition hover:border-accent hover:bg-accent/20"
                            >
                                Усі фільтри каталогу
                            </button>

                        </div>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-3">

                        {/* Категорії */}

                        {categories.length > 0 && (
                            <div className="min-w-0">

                                <label
                                    htmlFor="productCategoryFilter"
                                    className={labelClass}
                                >
                                    Категорія
                                </label>

                                <select
                                    id="productCategoryFilter"
                                    value={selectedCategory}
                                    onChange={(event) =>
                                        handleFilterChange(
                                            setSelectedCategory,
                                            event.target.value
                                        )
                                    }
                                    className={selectClass}
                                >

                                    <option value="">
                                        Усі категорії
                                    </option>

                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}

                                </select>

                            </div>
                        )}

                        {/* Ціна */}

                        <div className={`min-w-0 ${categories.length === 0
                            ? "col-span-2"
                            : ""
                            }`}>

                            <label
                                htmlFor="productSortFilter"
                                className={labelClass}
                            >
                                Ціна
                            </label>

                            <select
                                id="productSortFilter"
                                value={sortOrder}
                                onChange={(event) =>
                                    handleFilterChange(
                                        setSortOrder,
                                        event.target.value
                                    )
                                }
                                className={selectClass}
                            >

                                <option value="newest">
                                    За замовчуванням
                                </option>

                                <option value="price_asc">
                                    Спочатку дешевші
                                </option>

                                <option value="price_desc">
                                    Спочатку дорожчі
                                </option>

                            </select>

                        </div>

                        {/* Стан товару */}

                        {availableFilters.hasNew &&
                            availableFilters.hasUsed && (

                                <div className="col-span-2 min-w-0">

                                    <label
                                        htmlFor="productConditionFilter"
                                        className={labelClass}
                                    >
                                        Стан товару
                                    </label>

                                    <select
                                        id="productConditionFilter"
                                        value={selectedCondition}
                                        onChange={(event) =>
                                            handleFilterChange(
                                                setSelectedCondition,
                                                event.target.value
                                            )
                                        }
                                        className={selectClass}
                                    >

                                        <option value="">
                                            Будь-який стан
                                        </option>

                                        <option value="new">
                                            Нові товари
                                        </option>

                                        <option value="used">
                                            Вживані товари
                                        </option>

                                    </select>

                                </div>
                            )}

                    </div>

                    {/* Додаткові фільтри */}

                    {(availableFilters.hasDiscount ||
                        availableFilters.hasWholesale) && (

                            <div className="mt-3 flex flex-wrap items-center gap-2">

                                {/* Акційні товари */}

                                {availableFilters.hasDiscount && (
                                    <button
                                        type="button"
                                        aria-pressed={selectedDiscount === "discount"}
                                        onClick={() =>
                                            handleFilterChange(
                                                setSelectedDiscount,
                                                selectedDiscount === "discount"
                                                    ? ""
                                                    : "discount"
                                            )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition 
${selectedDiscount === "discount"
                                                ? "border-red-300 bg-red-100 text-red-700 dark:border-danger/40 dark:bg-danger/10 dark:text-danger dark:shadow-[0_0_10px_rgba(248,113,113,0.12)]"
                                                : "border-border bg-surface text-secondary hover:border-danger-border hover:text-danger"
                                            }
                                            `}
                                    >

                                        <Tag size={14} />

                                        Акційні товари

                                    </button>
                                )}

                                {/* Оптові товари */}

                                {availableFilters.hasWholesale && (
                                    <button
                                        type="button"
                                        aria-pressed={selectedWholesale}
                                        onClick={() =>
                                            handleFilterChange(
                                                setSelectedWholesale,
                                                !selectedWholesale
                                            )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition
${selectedWholesale
                                                ? "border-blue-300 bg-blue-100 text-blue-700 dark:border-accent/40 dark:bg-accent/10 dark:text-accent dark:shadow-[0_0_10px_rgba(114,154,255,0.12)]"
                                                : "border-border bg-surface text-secondary hover:border-accent-border hover:text-accent"
                                            }
                                            `}
                                    >

                                        <Package size={14} />

                                        Оптові товари

                                    </button>
                                )}

                            </div>
                        )}
                    {/* Скидання фільтрів */}

                    {hasActiveFilters && (
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3">

                            <span className="text-[11px] text-tertiary">

                                {hasMoreProducts
                                    ? "Повний каталог ще не завантажено"
                                    : `Відображено: ${visibleListings.length} із ${filteredListings.length}`
                                }

                            </span>

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-accent transition hover:text-blue-800 dark:hover:text-blue-300"
                            >

                                <X size={14} />

                                Скинути фільтри

                            </button>

                        </div>
                    )}

                </div>
            )}

            {/* Завантаження */}

            {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-tertiary">

                    <LoaderCircle
                        size={20}
                        className="animate-spin text-accent"
                    />

                    Завантаження товарів...

                </div>

            ) : error ? (

                <p className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger">

                    {error}

                </p>

            ) : needsAllListings && hasMoreProducts ? (

                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-sm text-tertiary">

                    {loadMoreError ? (
                        <>
                            <p className="text-danger">
                                {loadMoreError}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    loadListings(
                                        sessionRef.current,
                                        true
                                    )
                                }
                                className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-on-brand"
                            >
                                Повторити
                            </button>
                        </>
                    ) : (
                        <>
                            <LoaderCircle
                                size={22}
                                className="animate-spin text-accent"
                            />

                            Завантаження даних каталогу...
                        </>
                    )}

                </div>

            ) : (
                <>

                    {/* Картки товарів */}

                    {visibleListings.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">

                            {visibleListings.map((listing) => (
                                <ProductCard
                                    key={listing.id}
                                    listing={listing}
                                    onClick={openProduct}
                                />
                            ))}

                        </div>

                    ) : (

                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-muted px-5 py-12 text-center">

                            <ShoppingBag
                                size={34}
                                className="text-blue-400 dark:text-accent"
                            />

                            <p className="mt-3 text-sm font-bold text-primary">

                                {hasActiveFilters
                                    ? "За вашим запитом нічого не знайдено"
                                    : "У магазині поки немає товарів"}

                            </p>

                            <p className="mt-1 max-w-sm text-xs leading-5 text-tertiary">

                                {hasActiveFilters
                                    ? "Спробуйте змінити пошуковий запит або фільтри."
                                    : "Після публікації товари магазину з'являться тут."}

                            </p>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-4 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-on-brand transition hover:bg-brand-hover"
                                >

                                    Скинути фільтри

                                </button>
                            )}

                        </div>
                    )}

                    {/* Пагінація */}

                    {hasMore && (
                        <div className="mt-7 flex flex-col items-center gap-2">

                            <button
                                type="button"
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover disabled:opacity-60"
                            >
                                {loadingMore && (
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                )}

                                {loadingMore
                                    ? "Завантаження..."
                                    : "Завантажити ще"
                                }

                            </button>

                            <p className="text-[11px] text-tertiary">

                                Показано {visibleListings.length}

                                {!hasMoreProducts &&
                                    ` із ${filteredListings.length}`
                                }

                            </p>

                            {loadMoreError && (
                                <p className="text-xs text-danger">
                                    {loadMoreError}
                                </p>
                            )}

                        </div>
                    )}

                </>
            )}
            {selectedListing && (
                <ProductDetailsModal
                    listing={selectedListing}
                    onClose={() => setSelectedListing(null)}
                    onSelectRelated={setSelectedListing}
                />
            )}
        </section>
    );
}