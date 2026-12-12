
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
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
    House,
    LoaderCircle,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react";

import { db } from "../../../../firebase";
import {
    getProfileListingsCacheKey,
    readProfileListingsCache,
    saveProfileListingsCache,
} from "../../../../utils/cache/profileListingsCache";
import RealEstateCard from "../../../partners/realEstate/cards/RealEstateCard";
import RealEstateDetailsModal from "../../../partners/realEstate/details/RealEstateDetailsModal";
import { useContest } from "../../../../context/ContestContext";
const PAGE_SIZE = 8;

const buildQuery = (
    profileUid,
    cursor = null,
    loadAll = false
) => {
    const constraints = [
        where("partnerUid", "==", profileUid),
        where("partnerType", "==", "real_estate"),
        where("status", "==", "approved"),
        where("expiresAt", ">", Timestamp.now()),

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

const getCityName = (listing) => {
    return typeof listing.city === "string"
        ? listing.city
        : listing.city?.name || "";
};

const normalizeText = (value) => {
    return String(value || "")
        .toLocaleLowerCase("uk-UA")
        .trim()
        .replace(/\s+/g, " ");
};

// Для ділянок із ціною за сотку
// порівнюємо орієнтовну загальну вартість
const getSortingPrice = (listing) => {
    const realEstate = listing.realEstate || {};
    const price = Number(realEstate.price);

    if (!Number.isFinite(price) || price < 0) {
        return null;
    }

    if (
        realEstate.propertyType === "land" &&
        realEstate.priceMode === "per_sotka"
    ) {
        const landArea = Number(realEstate.landArea);

        return Number.isFinite(landArea) && landArea > 0
            ? price * landArea
            : null;
    }

    return price;
};

export default function RealEstateProfileListings({
    profileUid,
}) {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedListing, setSelectedListing] = useState(null);

    // Пошук і фільтри
    const [search, setSearch] = useState("");
    const [selectedCity, setSelectedCity] = useState("");
    const [selectedType, setSelectedType] = useState("");
    const [sortOrder, setSortOrder] = useState("default");
    const [selectedVideo, setSelectedVideo] = useState("");
    // Кількість видимих результатів
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

    const [hasMoreProperties, setHasMoreProperties] =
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
        "real_estate"
    );

    // Завантаження оголошень партнера
    // Завантаження оголошень партнера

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

            // Об'єднуємо оголошення без дублікатів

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

            // Прибираємо неактивні оголошення

            session.items = [
                ...uniqueListings.values(),
            ].filter((listing) => {
                const expiresAt =
                    listing.expiresAt?.toDate?.() ||
                    new Date(listing.expiresAt || 0);

                return (
                    listing.status === "approved" &&
                    expiresAt.getTime() > Date.now()
                );
            });

            // Зберігаємо курсор

            if (snapshot.docs.length > 0) {
                session.cursor =
                    snapshot.docs[
                    snapshot.docs.length - 1
                    ];
            }

            session.hasMore =
                !loadAll &&
                snapshot.size === PAGE_SIZE;

            // Не продовжуємо термін дії кешу
            // при дозавантаженні оголошень

            if (!session.loadedAt) {
                session.loadedAt = Date.now();
            }

            setListings(session.items);

            setHasMoreProperties(session.hasMore);

            // Зберігаємо каталог у спільному кеші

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

        } catch (err) {
            if (!isCurrentSession()) {
                return false;
            }

            console.error(
                "Помилка завантаження нерухомості:",
                err
            );

            if (initial) {
                setError(
                    "Не вдалося завантажити об'єкти нерухомості."
                );
            } else {
                setLoadMoreError(
                    "Не вдалося завантажити решту оголошень."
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


    // Початкове завантаження каталогу

    useEffect(() => {
        sessionRef.current = null;

        setListings([]);
        setError("");
        setLoading(true);
        setLoadingMore(false);
        setLoadMoreError("");
        setHasMoreProperties(false);
        setSelectedListing(null);

        setSearch("");
        setSelectedCity("");
        setSelectedType("");
        setSelectedVideo("");
        setSortOrder("default");
        setVisibleCount(PAGE_SIZE);
        setShowAllFilters(false);

        if (!profileUid) {
            setLoading(false);
            return;
        }

        // Перевіряємо наявність актуального кешу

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

            setHasMoreProperties(session.hasMore);

            setLoading(false);
        } else {
            // Завантажуємо перші 8 оголошень

            loadListings(session, false, true);
        }

        return () => {
            sessionRef.current = null;
        };

    }, [profileUid, cacheKey, loadListings]);
    const needsAllListings = Boolean(
        search.trim() ||
        selectedCity ||
        selectedType ||
        selectedVideo ||
        sortOrder !== "default" ||
        showAllFilters
    );

    // Дозавантаження каталогу для глобальної
    // фільтрації та сортування

    useEffect(() => {
        if (
            !needsAllListings ||
            !hasMoreProperties ||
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
        hasMoreProperties,
        loading,
        loadingMore,
        error,
        loadMoreError,
        search,
        loadListings,
    ]);
    // Список доступних міст
    const cities = useMemo(() => {
        const uniqueCities = new Map();

        listings.forEach((listing) => {
            const city = getCityName(listing).trim();

            if (!city) return;

            const key = normalizeText(city);

            if (!uniqueCities.has(key)) {
                uniqueCities.set(key, city);
            }
        });

        return [...uniqueCities.values()].sort((a, b) =>
            a.localeCompare(b, "uk")
        );
    }, [listings]);

    // Пошук, фільтрація та сортування
    const filteredListings = useMemo(() => {
        const searchWords = normalizeText(search)
            .split(" ")
            .filter(Boolean);

        const result = listings.filter((listing) => {
            // Пошук за назвою та містом
            if (searchWords.length > 0) {
                const searchableText = normalizeText(
                    [
                        listing.title || "",
                        getCityName(listing),
                    ].join(" ")
                );

                const matchesSearch = searchWords.every(
                    (word) => searchableText.includes(word)
                );

                if (!matchesSearch) {
                    return false;
                }
            }

            // Фільтр за містом
            if (
                selectedCity &&
                normalizeText(getCityName(listing)) !==
                normalizeText(selectedCity)
            ) {
                return false;
            }

            // Фільтр за типом
            if (
                selectedType &&
                listing.realEstate?.propertyType !== selectedType
            ) {
                return false;
            }
            // Фільтр за відеооглядом
            if (selectedVideo === "with_video") {
                if (!listing.realEstate?.video?.url?.trim()) {
                    return false;
                }
            }
            return true;
        });

        // За замовчуванням зберігаємо порядок Firestore
        if (sortOrder === "default") {
            return result;
        }

        result.sort((a, b) => {
            const priceA = getSortingPrice(a);
            const priceB = getSortingPrice(b);

            // Об'єкти без коректної ціни в кінці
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
        selectedCity,
        selectedType,
        sortOrder,
        selectedVideo,
    ]);

    const visibleListings = useMemo(() => {
        return filteredListings.slice(0, visibleCount);
    }, [filteredListings, visibleCount]);

    const hasMore =
        visibleCount < filteredListings.length ||
        hasMoreProperties;

    const hasActiveFilters = Boolean(
        search.trim() ||
        selectedCity ||
        selectedType ||
        selectedVideo ||
        sortOrder !== "default"
    );

    const handleSearchChange = (value) => {
        setSearch(value);
        setVisibleCount(PAGE_SIZE);
    };

    const handleCityChange = (value) => {
        setSelectedCity(value);
        setVisibleCount(PAGE_SIZE);
    };

    const handleTypeChange = (value) => {
        setSelectedType(value);
        setVisibleCount(PAGE_SIZE);
    };
    const handleVideoChange = (value) => {
        setSelectedVideo(value);
        setVisibleCount(PAGE_SIZE);
    };
    const handleSortChange = (value) => {
        setSortOrder(value);
        setVisibleCount(PAGE_SIZE);
    };

    const resetFilters = () => {
        setSearch("");
        setSelectedCity("");
        setSelectedType("");
        setSelectedVideo("");
        setSortOrder("default");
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

        // Спочатку використовуємо оголошення,
        // які вже були завантажені

        if (
            visibleCount < filteredListings.length
        ) {
            setVisibleCount(
                (current) => current + PAGE_SIZE
            );

            return;
        }

        if (!hasMoreProperties) return;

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

    const selectClass =
    "w-full min-w-0 rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-secondary outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/20";
       

    return (
        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-7">

            {/* Заголовок */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <House
                        size={21}
                        className="shrink-0 text-accent"
                    />

                    <h2 className="text-base font-semibold text-primary sm:text-lg">
                        Об'єкти нерухомості
                    </h2>
                    {canCollectBoots && !hasFound("v8m3q6r2n5") && (
                        <button
                            type="button"
                            disabled={Boolean(claimingBootId)}
                            onClick={() => claimItem("v8m3q6r2n5")}
                            aria-label="Забрати чобіток"
                            className="h-8 w-8 shrink-0 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-10 sm:w-10"
                        >
                            <img
                                src="/images/contest-boot.png"
                                alt=""
                                draggable={false}
                                className="h-full w-full object-contain drop-shadow-md"
                            />
                        </button>
                    )}
                </div>

                {!loading && !error && (
                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-accent/10 dark:text-accent dark:ring-1 dark:ring-inset dark:ring-accent/30">
                        {hasMoreProperties
                            ? `Завантажено: ${listings.length}+`
                            : `Знайдено: ${filteredListings.length}`
                        }
                    </span>
                )}
            </div>

            {/* Пошук і фільтри */}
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
                                handleSearchChange(event.target.value)
                            }
                            placeholder="Пошук за назвою або містом..."
                            aria-label="Пошук нерухомості"
                            className="w-full min-w-0 rounded-xl border border-border bg-input py-3 pl-10 pr-10 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/20"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => handleSearchChange("")}
                                aria-label="Очистити пошук"
                                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md p-1 text-tertiary transition hover:bg-hover hover:text-secondary"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                    {hasMoreProperties && !needsAllListings && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                            <p className="text-[11px] text-tertiary">
                                Доступні міста завантажених оголошень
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
                    {/* Фільтри */}
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Місто */}
                        <div className="min-w-0">
                            <label
                                htmlFor="realEstateCityFilter"
                                className="mb-1.5 block text-[11px] font-semibold text-tertiary"
                            >
                                Місто
                            </label>

                            <select
                                id="realEstateCityFilter"
                                value={selectedCity}
                                onChange={(event) =>
                                    handleCityChange(event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="">
                                    Усі міста
                                </option>

                                {cities.map((city) => (
                                    <option
                                        key={city}
                                        value={city}
                                    >
                                        {city}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Тип нерухомості */}
                        <div className="min-w-0">
                            <label
                                htmlFor="realEstateTypeFilter"
                                className="mb-1.5 block text-[11px] font-semibold text-tertiary"
                            >
                                Тип нерухомості
                            </label>

                            <select
                                id="realEstateTypeFilter"
                                value={selectedType}
                                onChange={(event) =>
                                    handleTypeChange(event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="">Усі типи</option>
                                <option value="house">Будинок</option>
                                <option value="land">Земельна ділянка</option>
                                <option value="commercial">Комерція</option>
                            </select>
                        </div>

                        {/* Сортування */}
                        <div className="min-w-0">
                            <label
                                htmlFor="realEstateSortFilter"
                                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-tertiary"
                            >
                                <SlidersHorizontal size={13} />
                                Сортування
                            </label>

                            <select
                                id="realEstateSortFilter"
                                value={sortOrder}
                                onChange={(event) =>
                                    handleSortChange(event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="default">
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
                        {/* Відеоогляд */}
                        <div className="min-w-0">
                            <label
                                htmlFor="realEstateVideoFilter"
                                className="mb-1.5 block text-[11px] font-semibold text-tertiary"
                            >
                                Відеоогляд
                            </label>

                            <select
                                id="realEstateVideoFilter"
                                value={selectedVideo}
                                onChange={(event) =>
                                    handleVideoChange(event.target.value)
                                }
                                className={selectClass}
                            >
                                <option value="">Усі оголошення</option>
                                <option value="with_video">З відеооглядом</option>
                            </select>
                        </div>
                    </div>

                    {/* Скидання фільтрів */}
                    {hasActiveFilters && (
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                            <span className="text-[11px] text-tertiary">
                                {hasMoreProperties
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

                    Завантаження нерухомості...
                </div>
            ) : error ? (
                <p className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger">
                    {error}
                </p>

            ) : needsAllListings && hasMoreProperties ? (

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
                    {visibleListings.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
                            {visibleListings.map((listing) => (
                                <RealEstateCard
                                    key={listing.id}
                                    listing={listing}
                                    onClick={setSelectedListing}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-muted px-5 py-12 text-center">
                            <House
                                size={34}
                                className="text-blue-400 dark:text-accent"
                            />

                            <p className="mt-3 text-sm font-bold text-primary">
                                {hasActiveFilters
                                    ? "За вашим запитом нічого не знайдено"
                                    : "Поки немає об'єктів нерухомості"}
                            </p>

                            <p className="mt-1 max-w-sm text-xs leading-5 text-tertiary">
                                {hasActiveFilters
                                    ? "Спробуйте змінити пошуковий запит або фільтри."
                                    : "Після публікації нові об'єкти партнера з'являться тут."}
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

                                {!hasMoreProperties &&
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

            {/* Модалка нерухомості */}
            <RealEstateDetailsModal
                listing={selectedListing}
                onClose={() => setSelectedListing(null)}
                onSelectRelated={setSelectedListing}
            />
        </section>
    );
}
