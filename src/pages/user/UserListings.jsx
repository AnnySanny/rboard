import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    collection,
    getDocsFromServer,
    query,
    where,
    orderBy,
    limit,
    startAfter,
    documentId,
    Timestamp,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import UserListingsStatistics from "../../components/listings/UserListingsStatistics";
import Navbar from "../../components/pageComponent/Navbar";
import Footer from "../../components/pageComponent/Footer";
import { useContest } from "../../context/ContestContext";
import {
    auth,
    db,
} from "../../firebase";
import {
    onAuthStateChanged,
} from "firebase/auth";
import ListingImageGallery from "../../components/listings/ListingImageGallery";
import ListingAdditionalLinksDisplay from "../../components/listings/ListingAdditionalLinksDisplay";
import RealEstateListingCard from "../../components/partners/realEstate/RealEstateListingCard";
import ProductListingCard from "../../components/partners/retail/ProductListingCard";
const PAGE_SIZE = 10;

const CACHE_DURATION = 5 * 60 * 1000;

const getCacheKey = (uid) =>
    `rboard:user-listings:v1:${uid}`;

// Отримання кешу

const getCachedListings = (uid) => {
    try {
        const raw = localStorage.getItem(
            getCacheKey(uid)
        );

        if (!raw) return null;

        const cached = JSON.parse(raw, (key, value) => {
            if (
                value?.__rboardTimestamp === true
            ) {
                return new Timestamp(
                    value.seconds,
                    value.nanoseconds
                );
            }

            return value;
        });

        if (
            !Array.isArray(cached.listings) ||
            !Number.isFinite(cached.cachedAt) ||
            Date.now() - cached.cachedAt >= CACHE_DURATION ||
            (cached.hasMore && !cached.cursor)
        ) {
            localStorage.removeItem(getCacheKey(uid));

            return null;
        }

        return cached;

    } catch {
        return null;
    }
};

// Збереження кешу

const saveCachedListings = (session) => {
    try {
        const data = {
            listings: session.items,
            cursor: session.cursor,
            hasMore: session.hasMore,
            cachedAt: session.cachedAt,
        };

        localStorage.setItem(
            getCacheKey(session.uid),

            JSON.stringify(data, function (key, value) {
                const original = this[key];

                if (original instanceof Timestamp) {
                    return {
                        __rboardTimestamp: true,
                        seconds: original.seconds,
                        nanoseconds: original.nanoseconds,
                    };
                }

                return value;
            })
        );

    } catch (error) {
        console.warn(
            "Не вдалося кешувати оголошення:",
            error
        );
    }
};

const LISTING_TYPES = [
    "Усі типи",
    "Продаж",
    "Купівля",
    "Оренда",
    "Послуга",
    "Робота",
    "Питання",
    "Обмін",
    "Віддам безкоштовно",
    "Загублено / знайдено",
    "Подія",
    "Оголошення громади",
    "Інше",
];

const STATUS_OPTIONS = [
    {
        value: "all",
        label: "Усі статуси",
    },
    {
        value: "approved",
        label: "Опубліковані",
    },
    {
        value: "pending",
        label: "На перевірці",
    },
    {
        value: "cancelled",
        label: "Відхилені",
    },
];


const formatDate = (value, compact = false) => {
    if (!value) {
        return "Дата не вказана";
    }

    const date =
        value?.toDate?.() ||
        (value instanceof Date
            ? value
            : new Date(value));

    if (Number.isNaN(date.getTime())) {
        return "Дата не вказана";
    }

    if (compact) {
        return date.toLocaleDateString("uk-UA", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    }

    return date.toLocaleString("uk-UA", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};


const getStatusData = (status) => {
    switch (status) {
        case "approved":
            return {
                label: "Опубліковано",
                className:
                    "border-emerald-100 bg-emerald-50 text-emerald-700",
            };

        case "cancelled":
            return {
                label: "Відхилено",
                className:
                    "border-red-100 bg-red-50 text-red-700",
            };

        case "pending":
        default:
            return {
                label: "На перевірці",
                className:
                    "border-amber-100 bg-amber-50 text-amber-700",
            };
    }
};



const getListingContacts = (listing) => {
    const contacts = [];

    const mainContact =
        listing.contactOriginal ||
        listing.contact;

    if (mainContact) {
        contacts.push({
            key: "main",
            label: "Основний",
            value: String(mainContact).trim(),
            type: "phone",
        });
    }

    const additional =
        listing.additionalContacts || {};

    const phoneContacts = [
        {
            key: "viber",
            label: "Viber",
        },
        {
            key: "whatsapp",
            label: "WhatsApp",
        },
    ];
    const telegramValue =
        typeof additional.telegram === "string"
            ? additional.telegram.trim()
            : "";

    const telegramIsPhone =
        telegramValue &&
        /^\+?[\d\s()-]{7,}$/.test(
            telegramValue
        );

    if (telegramValue && telegramIsPhone) {
        contacts.push({
            key: "telegram",
            label: "Telegram",
            value: telegramValue,
            type: "phone",
        });
    }
    phoneContacts.forEach(
        ({ key, label }) => {
            const value = additional[key];

            if (
                typeof value === "string" &&
                value.trim()
            ) {
                contacts.push({
                    key,
                    label,
                    value: value.trim(),
                    type: "phone",
                });
            }
        }
    );

    const groupedContacts = [];

    contacts.forEach((contact) => {
        const normalizedValue =
            contact.value.replace(/\D/g, "");

        if (!normalizedValue) {
            return;
        }

        const existing =
            groupedContacts.find(
                (item) =>
                    item.normalizedValue ===
                    normalizedValue
            );

        if (existing) {
            existing.labels.push(
                contact.label
            );
            return;
        }

        groupedContacts.push({
            key: contact.key,
            labels: [contact.label],
            value: contact.value,
            normalizedValue,
        });
    });

    const socialLinks = [];
    if (
        telegramValue &&
        !telegramIsPhone
    ) {
        socialLinks.push({
            key: "telegram",
            label: "Telegram",
            value: telegramValue,
        });
    }
    if (
        typeof additional.instagram ===
        "string" &&
        additional.instagram.trim()
    ) {
        socialLinks.push({
            key: "instagram",
            label: "Instagram",
            value: additional.instagram.trim(),
        });
    }

    if (
        typeof additional.facebook ===
        "string" &&
        additional.facebook.trim()
    ) {
        socialLinks.push({
            key: "facebook",
            label: "Facebook",
            value: additional.facebook.trim(),
        });
    }

    return {
        groupedContacts,
        socialLinks,
    };
};

const getSafeUrl = (value, type) => {
    const rawValue =
        String(value || "").trim();

    if (!rawValue) {
        return "#";
    }

    if (
        rawValue.startsWith("https://") ||
        rawValue.startsWith("http://")
    ) {
        return rawValue;
    }

    if (type === "telegram") {
        // @username
        if (rawValue.startsWith("@")) {
            return `https://t.me/${rawValue.slice(1)}`;
        }

        // t.me/username
        if (
            /^(t\.me|telegram\.me)\//i.test(
                rawValue
            )
        ) {
            return `https://${rawValue}`;
        }

        return `https://t.me/${rawValue}`;
    }

    if (type === "instagram") {
        if (
            rawValue.startsWith("@")
        ) {
            return `https://instagram.com/${rawValue.slice(
                1
            )}`;
        }
    }

    return `https://${rawValue}`;
};

const normalizeListing = (document) => {
    const data = document.data();

    return {
        ...data,

        id: document.id,

        title: data.title || "",

        comment: data.comment || "",

        type: data.type || "Інше",

        authorName: data.authorName || "",

        contact:
            data.contactOriginal ||
            data.contact ||
            "",

        contactOriginal:
            data.contactOriginal || "",

        additionalContacts:
            data.additionalContacts &&
                typeof data.additionalContacts === "object"
                ? data.additionalContacts
                : {},

        additionalLinks:
            Array.isArray(data.additionalLinks)
                ? data.additionalLinks
                : [],

        city: data.city || null,

        street: data.street || "",

        status: data.status || "pending",

        views: Number(data.views ?? 0),

        createdAt: data.createdAt || null,

        expiresAt: data.expiresAt || null,

        images: Array.isArray(data.images)
            ? data.images
            : [],
    };
};
const UserListings = () => {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const navigate = useNavigate();
    const [colorItems, setColorItems] = useState(() => {
        const items = Array.from({ length: 15 }, (_, index) => ({
            id: index,
            hue: index * 24,
        }));

        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [items[i], items[j]] = [items[j], items[i]];
        }

        return items;
    });

    const handleColorItem = async (item) => {
        if (
            !canCollectBoots ||
            hasFound("c9m4r7v2k8") ||
            claimingBootId
        ) {
            return;
        }

        if (item.hue === 0) {
            await claimItem("c9m4r7v2k8");
            return;
        }

        setColorItems((previous) =>
            previous.filter((element) => element.id !== item.id)
        );
    };


    const [listings, setListings] =
        useState([]);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [hasMore, setHasMore] =
        useState(false);

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);

    const [loadMoreError, setLoadMoreError] =
        useState("");

    const sessionRef = useRef(null);

    const [loading, setLoading] =
        useState(true);

    const [loadError, setLoadError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [typeFilter, setTypeFilter] =
        useState("Усі типи");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [sortOrder, setSortOrder] =
        useState("newest");

    const [deletingId, setDeletingId] =
        useState(null);
    const [expandedDescriptionId, setExpandedDescriptionId] =
        useState(null);
    const [
        showStatistics,
        setShowStatistics,
    ] = useState(false);
    // Завантаження оголошень з Firestore

    const loadListings = useCallback(async (
        session,
        loadAll = false,
        initial = false
    ) => {
        if (
            !session ||
            sessionRef.current !== session ||
            auth.currentUser?.uid !== session.uid ||
            session.loading
        ) {
            return false;
        }

        if (!session.hasMore) return true;

        session.loading = true;

        if (initial) {
            setLoading(true);
            setLoadError("");
        } else {
            setLoadingMore(true);
            setLoadMoreError("");
        }

        const isCurrentSession = () =>
            sessionRef.current === session &&
            auth.currentUser?.uid === session.uid;

        try {
            const constraints = [
                where("author.uid", "==", session.uid),

                orderBy("createdAt", "desc"),

                orderBy(documentId(), "desc"),
            ];

            // Продовжуємо з останнього документа

            if (session.cursor) {
                constraints.push(
                    startAfter(
                        session.cursor.createdAt,
                        session.cursor.id
                    )
                );
            }

            // Якщо не потрібні всі оголошення —
            // завантажуємо лише наступні 10

            if (!loadAll) {
                constraints.push(limit(PAGE_SIZE));
            }

            const listingsQuery = query(
                collection(db, "listings"),
                ...constraints
            );

            const snapshot = await getDocsFromServer(
                listingsQuery
            );

            if (!isCurrentSession()) {
                return false;
            }

            const receivedListings =
                snapshot.docs.map(normalizeListing);

            // Об'єднання без дублікатів

            const uniqueListings = new Map(
                session.items.map((listing) => [
                    listing.id,
                    listing,
                ])
            );

            receivedListings.forEach((listing) => {
                if (!session.deletedIds.has(listing.id)) {
                    uniqueListings.set(
                        listing.id,
                        listing
                    );
                }
            });

            session.items = [...uniqueListings.values()];

            // Зберігаємо курсор останнього документа

            if (snapshot.docs.length > 0) {
                const lastDocument =
                    snapshot.docs[snapshot.docs.length - 1];

                session.cursor = {
                    createdAt: lastDocument.data().createdAt,
                    id: lastDocument.id,
                };
            }

            session.hasMore =
                !loadAll &&
                snapshot.size === PAGE_SIZE;

            // Дозавантаження не продовжує термін
            // дії кешу попередніх оголошень

            if (!session.cachedAt) {
                session.cachedAt = Date.now();
            }

            setListings(session.items);

            setHasMore(session.hasMore);

            saveCachedListings(session);

            return true;

        } catch (error) {
            if (!isCurrentSession()) {
                return false;
            }

            console.error(
                "Помилка завантаження оголошень:",
                error
            );

            if (initial) {
                setLoadError(
                    "Не вдалося завантажити ваші оголошення."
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

    // Початкове завантаження

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(
            auth,
            (currentUser) => {
                // Скидаємо попередню сесію

                sessionRef.current = null;

                setListings([]);
                setHasMore(false);
                setVisibleCount(PAGE_SIZE);
                setLoadingMore(false);
                setLoadMoreError("");
                setLoadError("");

                setSearch("");
                setTypeFilter("Усі типи");
                setStatusFilter("all");
                setSortOrder("newest");
                setShowStatistics(false);

                if (!currentUser) {
                    setLoading(false);

                    setLoadError(
                        "Не вдалося визначити користувача."
                    );

                    return;
                }

                const uid = currentUser.uid;

                const cached = getCachedListings(uid);

                const session = {
                    uid,

                    items: cached?.listings || [],

                    cursor: cached?.cursor || null,

                    hasMore: cached?.hasMore ?? true,

                    cachedAt: cached?.cachedAt || 0,

                    loading: false,

                    deletedIds: new Set(),
                };

                sessionRef.current = session;

                // Якщо кеш актуальний —
                // не робимо запит до Firestore

                if (cached) {
                    setListings(session.items);

                    setHasMore(session.hasMore);

                    setLoading(false);

                    return;
                }

                // Якщо кешу немає —
                // завантажуємо перші 10

                loadListings(session, false, true);
            }
        );

        return () => {
            sessionRef.current = null;

            unsubscribeAuth();
        };

    }, [loadListings]);

    const needsAllListings = Boolean(
        search.trim() ||
        typeFilter !== "Усі типи" ||
        statusFilter !== "all" ||
        sortOrder !== "newest" ||
        showStatistics
    );

    // Дозавантаження для глобальної фільтрації

    useEffect(() => {
        if (
            !needsAllListings ||
            !hasMore ||
            loading ||
            loadingMore ||
            loadError ||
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
        hasMore,
        loading,
        loadingMore,
        loadError,
        loadMoreError,
        search,
        loadListings,
    ]);

    // Скидання кількості видимих карток
    // при зміні параметрів пошуку

    useEffect(() => {
        setVisibleCount(PAGE_SIZE);
    }, [
        search,
        typeFilter,
        statusFilter,
        sortOrder,
    ]);

    const filteredListings =
        useMemo(() => {
            const normalizedSearch =
                search
                    .trim()
                    .toLowerCase();

            const result =
                listings.filter(
                    (listing) => {
                        const matchesType =
                            typeFilter ===
                            "Усі типи" ||
                            listing.type ===
                            typeFilter;

                        const matchesStatus =
                            statusFilter ===
                            "all" ||
                            listing.status ===
                            statusFilter;

                        const cityName =
                            typeof listing.city ===
                                "string"
                                ? listing.city
                                : listing.city?.name ||
                                listing.city
                                    ?.label ||
                                "";

                        const searchableText = [
                            listing.title,
                            listing.comment,
                            listing.type,
                            listing.authorName,
                            listing.contact,
                            cityName,
                            listing.street,
                            listing.product?.categoryName,
                        ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase();

                        const matchesSearch =
                            !normalizedSearch ||
                            searchableText.includes(
                                normalizedSearch
                            );

                        return (
                            matchesType &&
                            matchesStatus &&
                            matchesSearch
                        );
                    }
                );

            result.sort(
                (
                    firstListing,
                    secondListing
                ) => {
                    const firstDate =
                        firstListing.createdAt
                            ?.toDate?.()
                            ?.getTime?.() || 0;

                    const secondDate =
                        secondListing.createdAt
                            ?.toDate?.()
                            ?.getTime?.() || 0;

                    if (sortOrder === "oldest") {
                        return firstDate - secondDate;
                    }

                    if (sortOrder === "alphabetical") {
                        return firstListing.title.localeCompare(
                            secondListing.title,
                            "uk"
                        );
                    }

                    if (sortOrder === "views-desc") {
                        return (
                            Number(secondListing.views ?? 0) -
                            Number(firstListing.views ?? 0)
                        );
                    }

                    if (sortOrder === "views-asc") {
                        return (
                            Number(firstListing.views ?? 0) -
                            Number(secondListing.views ?? 0)
                        );
                    }

                    return secondDate - firstDate;
                }
            );

            return result;
        }, [
            listings,
            search,
            typeFilter,
            statusFilter,
            sortOrder,
        ]);


    // Оголошення, які відображаються

    const visibleListings = useMemo(() => {
        return filteredListings.slice(
            0,
            visibleCount
        );
    }, [
        filteredListings,
        visibleCount,
    ]);

    const canLoadMore =
        visibleCount < filteredListings.length ||
        hasMore;

    // Завантаження наступної сторінки

    const handleLoadMore = async () => {
        if (loadingMore) return;

        // Якщо наступні оголошення вже є в кеші,
        // запит до Firestore не потрібний

        if (visibleCount < filteredListings.length) {
            setVisibleCount(
                (previous) => previous + PAGE_SIZE
            );

            return;
        }

        if (!hasMore) return;

        const session = sessionRef.current;

        const success = await loadListings(session);

        if (
            success &&
            sessionRef.current === session
        ) {
            setVisibleCount(
                (previous) => previous + PAGE_SIZE
            );
        }
    };
    const getCityName = (city) => {
        if (!city) {
            return "";
        }

        if (
            typeof city === "string"
        ) {
            return city;
        }

        return (
            city.name ||
            city.label ||
            city.city ||
            ""
        );
    };

    const getLocation = (
        listing
    ) => {
        const parts = [
            getCityName(
                listing.city
            ),
            listing.street,
        ].filter(Boolean);

        return (
            parts.join(", ") ||
            "Не вказано"
        );
    };

    const handleDelete = async (listing) => {
        let selectedItem = false;

        const result = await Swal.fire({
            icon: "warning",
            title: "Видалити оголошення?",
            text: `Оголошення «${listing.title || "Без назви"}» буде назавжди видалено.`,

            showCancelButton: true,
            confirmButtonText: "Видалити",
            cancelButtonText: "Скасувати",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true,

            didOpen: (popup) => {
                if (
                    !canCollectBoots ||
                    hasFound("m8k4s2p9v7") ||
                    claimingBootId
                ) {
                    return;
                }

                const element = document.createElement("button");

                element.type = "button";

                element.className =
                    "absolute top-2 right-2 z-10 h-12 w-12 cursor-pointer transition-transform hover:scale-110 active:scale-90 sm:h-14 sm:w-14";

                element.setAttribute(
                    "aria-label",
                    "Забрати чобіток"
                );

                const image = document.createElement("img");

                image.src = "/images/contest-boot.png";
                image.alt = "";
                image.draggable = false;

                image.className =
                    "h-full w-full object-contain drop-shadow-md";

                element.appendChild(image);

                element.addEventListener("click", (event) => {
                    event.preventDefault();
                    event.stopPropagation();

                    selectedItem = true;

                    Swal.close();
                });

                popup.style.position = "relative";
                popup.appendChild(element);
            },
        });

        if (selectedItem) {
            await claimItem("m8k4s2p9v7");
            return;
        }

        if (!result.isConfirmed) {
            return;
        }

        setDeletingId(listing.id);

        try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error(
                    "Необхідна авторизація."
                );
            }

            const idToken =
                await currentUser.getIdToken();

            const response = await fetch(
                "/.netlify/functions/delete-listing",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                        Authorization:
                            `Bearer ${idToken}`,
                    },
                    body: JSON.stringify({
                        listingId: listing.id,
                    }),
                }
            );

            let responseData = null;

            try {
                responseData =
                    await response.json();
            } catch {
                responseData = null;
            }

            if (!response.ok) {
                throw new Error(
                    responseData?.message ||
                    "Не вдалося видалити оголошення."
                );
            }
            // Видаляємо оголошення зі списку та кешу

            const session = sessionRef.current;

            if (session?.uid === currentUser.uid) {
                session.deletedIds.add(listing.id);

                session.items = session.items.filter(
                    (item) => item.id !== listing.id
                );

                setListings(session.items);

                saveCachedListings(session);
            } else {
                try {
                    localStorage.removeItem(
                        getCacheKey(currentUser.uid)
                    );
                } catch {
                    // localStorage може бути недоступним
                }
            }
            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Оголошення видалено",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });
        } catch (error) {
            console.error(
                "Помилка видалення оголошення:",
                error
            );

            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title:
                    error?.message ||
                    "Не вдалося видалити оголошення",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-100">
            <Navbar />

            <main className="flex-1">
                <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                    <div className="space-y-6">
                        {/* Заголовок */}
                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <span className="text-sm font-bold uppercase tracking-widest text-blue-600">
                                        Особистий кабінет
                                    </span>

                                    <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                                        Мої оголошення
                                    </h1>

                                    <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
                                        Переглядайте та
                                        керуйте своїми
                                        оголошеннями.
                                    </p>
                                </div>

                                {!loading &&
                                    !loadError && (
                                        <div className="flex flex-wrap items-center gap-3">
                                            <div className="shrink-0 rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
                                                {hasMore
                                                    ? "Завантажено: "
                                                    : "Оголошень: "}

                                                {listings.length}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowStatistics(
                                                        (previous) => !previous
                                                    )
                                                }
                                                className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold transition ${showStatistics
                                                    ? "bg-slate-900 text-white hover:bg-slate-800"
                                                    : "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                                                    }`}
                                            >
                                                <svg
                                                    className="h-4 w-4"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M3 3v18h18" />
                                                    <path d="M7 16v-4" />
                                                    <path d="M12 16V8" />
                                                    <path d="M17 16v-7" />
                                                </svg>

                                                {showStatistics
                                                    ? "Сховати статистику"
                                                    : "Показати статистику"}
                                            </button>
                                        </div>
                                    )}
                            </div>
                        </section>
                        {showStatistics && (
                            hasMore ? (
                                <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">

                                    {loadMoreError
                                        ? "Не вдалося завантажити дані статистики."
                                        : "Завантаження статистики..."}

                                </section>
                            ) : (
                                <UserListingsStatistics
                                    listings={listings}
                                    onClose={() =>
                                        setShowStatistics(false)
                                    }
                                />
                            )
                        )}
                        {canCollectBoots && !hasFound("c9m4r7v2k8") && (
                            <section className="overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 p-5 shadow-sm sm:p-8">

                                <div className="text-center">
                                    <h2 className="text-xl font-black text-slate-950 sm:text-3xl">
                                        Знайди справжній чобіток!
                                    </h2>

                                    <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
                                        Серед цих чобітків лише один справжній.
                                        Спробуй його відшукати!
                                    </p>
                                </div>

                                <div className="mx-auto mt-6 grid max-w-3xl grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-5">
                                    {colorItems.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            disabled={Boolean(claimingBootId)}
                                            onClick={() => handleColorItem(item)}
                                            aria-label="Перевірити чобіток"
                                            className="flex aspect-square min-w-0 cursor-pointer touch-manipulation items-center justify-center rounded-2xl border border-white bg-white/70 p-2 shadow-sm transition-all duration-300 hover:scale-105 hover:border-blue-200 hover:bg-white active:scale-90 disabled:opacity-50 sm:p-4"
                                        >
                                            <img
                                                src="/images/contest-boot.png"
                                                alt=""
                                                draggable={false}
                                                style={{
                                                    filter: `hue-rotate(${item.hue}deg)`,
                                                }}
                                                className="pointer-events-none h-full w-full select-none object-contain drop-shadow-md"
                                            />
                                        </button>
                                    ))}
                                </div>

                                <div className="mt-5 text-center">
                                    <span className="inline-flex rounded-full bg-white px-4 py-2 text-xs font-bold text-blue-600 shadow-sm sm:text-sm">
                                        Залишилося чобітків: {colorItems.length}
                                    </span>
                                </div>

                            </section>
                        )}
                        {/* Пошук і фільтри */}
                        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                            <div className="flex flex-col gap-3 lg:flex-row">
                                {/* Пошук */}
                                <div className="relative flex-1">
                                    <svg
                                        className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <circle
                                            cx="11"
                                            cy="11"
                                            r="8"
                                        />

                                        <path d="m21 21-4.3-4.3" />
                                    </svg>

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(
                                            event
                                        ) =>
                                            setSearch(
                                                event.target
                                                    .value
                                            )
                                        }
                                        placeholder="Пошук серед моїх оголошень..."
                                        className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    />
                                </div>

                                {/* Тип */}
                                <div className="relative lg:w-52">
                                    <select
                                        value={typeFilter}
                                        onChange={(
                                            event
                                        ) =>
                                            setTypeFilter(
                                                event.target
                                                    .value
                                            )
                                        }
                                        className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    >
                                        {LISTING_TYPES.map(
                                            (type) => (
                                                <option
                                                    key={type}
                                                    value={type}
                                                >
                                                    {type}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    <SelectArrow />
                                </div>

                                {/* Статус */}
                                <div className="relative lg:w-48">
                                    <select
                                        value={
                                            statusFilter
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setStatusFilter(
                                                event.target
                                                    .value
                                            )
                                        }
                                        className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    >
                                        {STATUS_OPTIONS.map(
                                            (status) => (
                                                <option
                                                    key={
                                                        status.value
                                                    }
                                                    value={
                                                        status.value
                                                    }
                                                >
                                                    {
                                                        status.label
                                                    }
                                                </option>
                                            )
                                        )}
                                    </select>

                                    <SelectArrow />
                                </div>

                                {/* Сортування */}
                                <div className="relative lg:w-48">
                                    <select
                                        value={sortOrder}
                                        onChange={(
                                            event
                                        ) =>
                                            setSortOrder(
                                                event.target
                                                    .value
                                            )
                                        }
                                        className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-4 pr-10 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    >
                                        <option value="newest">
                                            Спочатку нові
                                        </option>

                                        <option value="oldest">
                                            Спочатку старі
                                        </option>

                                        <option value="alphabetical">
                                            За назвою
                                        </option>

                                        <option value="views-desc">
                                            Найбільше переглядів
                                        </option>

                                        <option value="views-asc">
                                            Найменше переглядів
                                        </option>
                                    </select>

                                    <SelectArrow />
                                </div>
                            </div>
                        </section>

                        {/* Завантаження */}
                        {loading && (
                            <section className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

                                <p className="mt-4 text-sm font-semibold text-slate-500">
                                    Завантаження
                                    оголошень...
                                </p>
                            </section>
                        )}

                        {/* Помилка */}
                        {!loading &&
                            loadError && (
                                <section className="rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
                                    <p className="font-semibold text-red-700">
                                        {loadError}
                                    </p>
                                </section>
                            )}

                        {/* Порожній результат */}
                        {!loading &&
                            !loadError &&
                            (!needsAllListings || !hasMore) &&
                            filteredListings.length === 0 && (
                                <section className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                        <svg
                                            className="h-7 w-7"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                        >
                                            <path d="M4 6h16" />
                                            <path d="M4 12h16" />
                                            <path d="M4 18h10" />
                                        </svg>
                                    </div>

                                    <h2 className="mt-4 text-lg font-black text-slate-900">
                                        Оголошень не
                                        знайдено
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Тут з’являться
                                        ваші оголошення
                                        або змініть
                                        параметри пошуку.
                                    </p>
                                </section>
                            )}

                        {/* Оголошення */}
                        {!loading &&
                            !loadError &&
                            filteredListings.length >
                            0 && (
                                <div className="space-y-4">
                                    {visibleListings.map(
                                        (listing) => {

                                            if (
                                                listing.listingKind === "partner" &&
                                                listing.partnerType === "real_estate"
                                            ) {
                                                return (
                                                    <RealEstateListingCard
                                                        key={listing.id}
                                                        listing={listing}
                                                        deleting={deletingId === listing.id}
                                                        onDelete={() => handleDelete(listing)}
                                                        onEdit={() =>
                                                            navigate(
                                                                `/user/partner/edit/real-estate/${listing.id}`
                                                            )
                                                        }
                                                    />
                                                );
                                            }
                                            if (
                                                listing.listingKind === "partner" &&
                                                listing.partnerType === "retail"
                                            ) {
                                                return (
                                                    <ProductListingCard
                                                        key={listing.id}
                                                        listing={listing}
                                                        deleting={deletingId === listing.id}
                                                        onDelete={() => handleDelete(listing)}
                                                        onEdit={() =>
                                                            navigate(
                                                                `/user/partner/edit/retail/${listing.id}`
                                                            )
                                                        }
                                                    />
                                                );
                                            }
                                            const status =
                                                getStatusData(
                                                    listing.status
                                                );

                                            const {
                                                groupedContacts,
                                                socialLinks,
                                            } = getListingContacts(listing);

                                            return (
                                                <article
                                                    key={
                                                        listing.id
                                                    }
                                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6"
                                                >
                                                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                                                        <div className="min-w-0 flex-1">
                                                            {/* Верх картки */}

                                                            {/* Верх картки */}
                                                            <div className="space-y-2">

                                                                <div className="flex items-start justify-between gap-2 sm:block">

                                                                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 sm:gap-2">

                                                                        {/* Тип оголошення */}
                                                                        <span className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 sm:px-3 sm:text-xs">
                                                                            {listing.type}
                                                                        </span>

                                                                        {/* Статус */}
                                                                        <span
                                                                            className={`inline-flex rounded-full border px-2 py-1 text-[11px] font-bold sm:px-3 sm:text-xs ${status.className}`}
                                                                        >
                                                                            {status.label}
                                                                        </span>

                                                                        {/* Дата публікації — ПК */}
                                                                        <span className="hidden items-center gap-1.5 text-xs font-medium text-slate-400 sm:inline-flex">
                                                                            <ClockIcon />
                                                                            {formatDate(listing.createdAt)}
                                                                        </span>

                                                                        {/* Активне до — ПК */}
                                                                        {listing.status === "approved" &&
                                                                            listing.expiresAt && (
                                                                                <span className="hidden items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs sm:inline-flex">
                                                                                    <ClockIcon />

                                                                                    <span className="font-medium text-slate-500">
                                                                                        Активне до:
                                                                                    </span>

                                                                                    <span className="font-bold text-emerald-700">
                                                                                        {formatDate(listing.expiresAt)}
                                                                                    </span>
                                                                                </span>
                                                                            )}

                                                                        {/* Перегляди — ПК */}
                                                                        <span className="hidden items-center gap-1.5 text-xs font-bold text-blue-600 sm:inline-flex">
                                                                            <EyeIcon />
                                                                            {listing.views}
                                                                        </span>
                                                                    </div>

                                                                    {/* Кнопки дій — мобільні */}
                                                                    <div className="flex shrink-0 items-center gap-1.5 sm:hidden">

                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                navigate(
                                                                                    `/user/listings/${listing.id}/edit`
                                                                                )
                                                                            }
                                                                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                                                                            aria-label="Редагувати оголошення"
                                                                            title="Редагувати оголошення"
                                                                        >
                                                                            <EditIcon />
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDelete(listing)}
                                                                            disabled={deletingId === listing.id}
                                                                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-500 transition hover:bg-red-100 disabled:opacity-50"
                                                                            aria-label="Видалити оголошення"
                                                                            title="Видалити оголошення"
                                                                        >
                                                                            {deletingId === listing.id ? (
                                                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600" />
                                                                            ) : (
                                                                                <TrashIcon />
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </div>


                                                            {/* Назва */}
                                                            <h2 className="mt-4 text-xl font-black leading-snug text-slate-950 sm:text-2xl">
                                                                {listing.title || "Без назви"}
                                                            </h2>

                                                            {/* Компактна інформація — мобільні */}
                                                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 sm:hidden">

                                                                {/* Дата публікації */}
                                                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-slate-400">
                                                                    <ClockIcon />
                                                                    {formatDate(listing.createdAt, true)}
                                                                </span>

                                                                {/* Термін дії */}
                                                                {listing.status === "approved" &&
                                                                    listing.expiresAt && (
                                                                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-700">
                                                                            <ClockIcon />
                                                                            До {formatDate(listing.expiresAt, true)}
                                                                        </span>
                                                                    )}

                                                                {/* Перегляди */}
                                                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-blue-600">
                                                                    <EyeIcon />
                                                                    {listing.views}
                                                                </span>
                                                            </div>


                                                            {/* Дані */}
                                                            <div
                                                                className={`mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 ${listing.additionalLinks.length > 0
                                                                    ? "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1fr)]"
                                                                    : "lg:grid-cols-3"
                                                                    }`}
                                                            >
                                                                <InfoItem
                                                                    label="Автор"
                                                                    value={
                                                                        listing.authorName ||
                                                                        "Не вказано"
                                                                    }
                                                                />

                                                                <div>
                                                                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                                                                        Контакти
                                                                    </p>

                                                                    {groupedContacts.length === 0 &&
                                                                        socialLinks.length === 0 ? (
                                                                        <p className="mt-1 text-sm font-semibold text-slate-500">
                                                                            Не вказано
                                                                        </p>
                                                                    ) : (
                                                                        <div className="mt-2 space-y-2">
                                                                            {groupedContacts.map(
                                                                                (contact) => (
                                                                                    <div
                                                                                        key={
                                                                                            contact.normalizedValue
                                                                                        }
                                                                                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
                                                                                    >
                                                                                        <p className="text-[11px] font-bold text-slate-400">
                                                                                            {contact.labels.join(
                                                                                                ", "
                                                                                            )}
                                                                                        </p>

                                                                                        <p className="mt-0.5 break-all text-sm font-bold text-slate-800">
                                                                                            {contact.value}
                                                                                        </p>
                                                                                    </div>
                                                                                )
                                                                            )}

                                                                            {socialLinks.length > 0 && (
                                                                                <div className="flex flex-wrap gap-2">
                                                                                    {socialLinks.map(
                                                                                        (contact) => (
                                                                                            <a
                                                                                                key={contact.key}
                                                                                                href={getSafeUrl(
                                                                                                    contact.value,
                                                                                                    contact.key
                                                                                                )}
                                                                                                target="_blank"
                                                                                                rel="noopener noreferrer"
                                                                                                className="inline-flex items-center rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-600 transition hover:border-blue-200 hover:bg-blue-100 hover:text-blue-700"
                                                                                            >
                                                                                                {contact.label}
                                                                                            </a>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                {(listing.additionalLinks?.length ?? 0) > 0 && (
                                                                    <ListingAdditionalLinksDisplay
                                                                        links={listing.additionalLinks}
                                                                    />
                                                                )}
                                                                <InfoItem
                                                                    label="Місце"
                                                                    value={getLocation(
                                                                        listing
                                                                    )}
                                                                />
                                                            </div>

                                                            {/* Опис */}

                                                            {/* Опис */}
                                                            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                                                                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                                                                    Опис
                                                                </p>

                                                                <p
                                                                    className={`
                                                                mt-2 whitespace-pre-line break-words
                                                                text-sm leading-6 text-slate-700
                                                                ${expandedDescriptionId === listing.id
                                                                            ? ""
                                                                            : "line-clamp-2 sm:line-clamp-none"
                                                                        }
                                                            `}
                                                                >
                                                                    {listing.comment || "Опис не вказано"}
                                                                </p>

                                                                {listing.comment?.length > 90 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setExpandedDescriptionId(
                                                                                expandedDescriptionId === listing.id
                                                                                    ? null
                                                                                    : listing.id
                                                                            )
                                                                        }
                                                                        className="
                                                                            mt-2 inline-flex items-center
                                                                            text-sm font-semibold text-blue-600
                                                                            transition hover:text-blue-700
                                                                            sm:hidden
                                                                        "
                                                                    >
                                                                        {expandedDescriptionId === listing.id
                                                                            ? "Згорнути ↑"
                                                                            : "Детальніше ↓"}
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <ListingImageGallery
                                                                images={listing.images}
                                                            />
                                                        </div>

                                                        {/* Дії */}
                                                        <div className="hidden shrink-0 items-center gap-2 self-end sm:flex lg:self-start">
                                                            {/* Редагувати */}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/user/listings/${listing.id}/edit`
                                                                    )
                                                                }
                                                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition hover:border-blue-200 hover:bg-blue-100 hover:text-blue-700"
                                                                aria-label="Редагувати оголошення"
                                                                title="Редагувати оголошення"
                                                            >
                                                                <EditIcon />
                                                            </button>

                                                            {/* Видалити */}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleDelete(listing)
                                                                }
                                                                disabled={
                                                                    deletingId === listing.id
                                                                }
                                                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-500 transition hover:border-red-200 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                                aria-label="Видалити оголошення"
                                                                title="Видалити оголошення"
                                                            >
                                                                {deletingId === listing.id ? (
                                                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600" />
                                                                ) : (
                                                                    <TrashIcon />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </article>
                                            );
                                        }
                                    )}
                                </div>
                            )}

                        {/* Пагінація */}

                        {!loading &&
                            !loadError &&
                            canLoadMore &&
                            !(needsAllListings && hasMore) && (
                                <div className="flex flex-col items-center gap-2 py-3">

                                    <button
                                        type="button"
                                        onClick={handleLoadMore}
                                        disabled={loadingMore}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >

                                        {loadingMore && (
                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                        )}

                                        {loadingMore
                                            ? "Завантаження..."
                                            : "Завантажити ще"}

                                    </button>

                                    <p className="text-xs text-slate-400">
                                        Показано {visibleListings.length}
                                        {!hasMore &&
                                            ` із ${filteredListings.length}`}
                                    </p>

                                </div>
                            )}

                        {/* Дозавантаження для пошуку та статистики */}

                        {needsAllListings && hasMore && !loadError &&
                            !loadMoreError && (
                                <div className="flex items-center justify-center gap-2 py-4 text-sm text-slate-500">

                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />

                                    Завантаження даних для фільтрації...

                                </div>
                            )}

                        {/* Помилка дозавантаження */}

                        {loadMoreError && (
                            <div className="flex flex-col items-center gap-3 py-4">

                                <p className="text-center text-sm text-red-600">
                                    {loadMoreError}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (needsAllListings) {
                                            loadListings(
                                                sessionRef.current,
                                                true
                                            );
                                        } else {
                                            handleLoadMore();
                                        }
                                    }}
                                    className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                                >
                                    Повторити
                                </button>

                            </div>
                        )}

                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
};

const InfoItem = ({
    label,
    value,
    blue = false,
}) => {
    return (
        <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {label}
            </p>

            <p
                className={`mt-1 break-words text-sm font-semibold ${blue
                    ? "text-blue-600"
                    : "text-slate-800"
                    }`}
            >
                {value}
            </p>
        </div>
    );
};

const SelectArrow = () => (
    <svg
        className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <path d="m6 9 6 6 6-6" />
    </svg>
);

const ClockIcon = () => (
    <svg
        className="h-3.5 w-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <circle
            cx="12"
            cy="12"
            r="9"
        />
        <path d="M12 7v5l3 2" />
    </svg>
);

const EyeIcon = () => (
    <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle
            cx="12"
            cy="12"
            r="3"
        />
    </svg>
);

const TrashIcon = () => (
    <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6l-1 14H6L5 6" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
    </svg>
);
const EditIcon = () => (
    <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
);
export default UserListings;