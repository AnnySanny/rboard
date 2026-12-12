import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import {
    collection,
    doc,
    getDocs,
    limit,
    orderBy,
    query,
    serverTimestamp,
    startAfter,
    updateDoc,
    where,
    Timestamp,
    getCountFromServer,
    runTransaction,
} from "firebase/firestore";
import ListingCancellationModal from "../../../components/admin/listings/ListingCancellationModal";
import ListingsViewSwitcher from "../../../components/ui/ListingsViewSwitcher";
import FacebookPostModal from "../../../components/admin/FacebookPostModal";
import AdminListingActions from "../../../components/admin/listings/AdminListingActions";
import AdminListingCard from "../../../components/admin/listings/AdminListingCard";
import AdminListingDetailsModal from "../../../components/admin/listings/AdminListingDetailsModal";
import AdminListingsTable from "../../../components/admin/listings/AdminListingsTable";
import AdminFilterBar from "../../../components/ui/AdminFilterBar";
import { db, auth } from "../../../firebase";
import {
    invalidateHomeListingsCache,
    invalidateHomeListingCache,
} from "../../../utils/cache/homeListingsCache";
import {
    RAKHIV_DISTRICT_PLACES,
} from "../../../components/listings/forms/CityAutocomplete";
import {
    createAdminLog,
    ADMIN_LOG_ACTIONS,
} from "../../../utils/admin/adminLogger";
import {
    buildListingSearchTokens,
    normalizeSearchText,
} from "../../../utils/listings/listingSearch";
const LISTING_TYPES = [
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
const Toast = Swal.mixin({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    showCloseButton: true,
});
const EXTENSION_OPTIONS = [
    {
        value: "7-days",
        label: "7 днів",
    },
    {
        value: "14-days",
        label: "14 днів",
    },
    {
        value: "1-month",
        label: "1 місяць",
    },
    {
        value: "1.5-months",
        label: "1.5 місяці",
    },
    {
        value: "2-months",
        label: "2 місяці",
    },
    {
        value: "3-months",
        label: "3 місяці",
    },
    {
        value: "6-months",
        label: "Півроку",
    },
];
const SHORTEN_OPTIONS = [
    {
        value: "30-minutes",
        label: "30 хвилин",
    },
    {
        value: "1-hour",
        label: "1 година",
    },
    {
        value: "1-day",
        label: "1 день",
    },
    {
        value: "7-days",
        label: "7 днів",
    },
    {
        value: "14-days",
        label: "14 днів",
    },
    {
        value: "1-month",
        label: "1 місяць",
    },
    {
        value: "1.5-months",
        label: "1.5 місяці",
    },
    {
        value: "2-months",
        label: "2 місяці",
    },
    {
        value: "3-months",
        label: "3 місяці",
    },
    {
        value: "6-months",
        label: "Півроку",
    },
];
const LISTING_LIFETIME_DAYS = 7;
const LISTINGS_PER_PAGE = 25;
const EXPIRED_BATCH_SIZE = 100;
const SEARCH_BATCH_SIZE = 40;
const MAX_SEARCH_CANDIDATES = 240;
const MIN_SEARCH_LENGTH = 3;
const STATUS_OPTIONS = [
    {
        value: "pending",
        label: "На перевірці",
    },
    {
        value: "approved",
        label: "Опубліковано",
    },
    {
        value: "expired",
        label: "Термін закінчився",
    },
    {
        value: "cancelled",
        label: "Скасовано",
    },
];

const getStatusData = (
    status,
    expired = false
) => {
    if (expired) {
        return {
            label: "Термін закінчено",
            className:
                "border-border-strong bg-muted text-secondary",
        };
    }

    switch (status) {
        case "approved":
            return {
                label: "Опубліковано",
                className:
                    "border-success-border bg-success-soft text-success",
            };
        case "partner_terminated":
            return {
                label: "Партнерство розірвано",
                className:
                    "border-danger-border bg-danger-soft text-danger",
            };
        case "partner_paused":
            return {
                label: "Партнерство призупинено",
                className:
                    "border-warning-border bg-warning-soft text-warning",
            };
        case "cancelled":
            return {
                label: "Скасовано",
                className:
                    "border-danger-border bg-danger-soft text-danger",
            };

        case "pending":
        default:
            return {
                label: "На перевірці",
                className:
                    "border-warning-border bg-warning-soft text-warning",
            };
    }
};

const getDateFromFirestore = (value) => {
    if (!value) {
        return null;
    }

    if (typeof value.toDate === "function") {
        return value.toDate();
    }

    const parsedDate = new Date(value);

    return Number.isNaN(parsedDate.getTime())
        ? null
        : parsedDate;
};
const isListingExpired = (listing) => {
    if (listing.status === "expired") {
        return true;
    }

    if (
        listing.status !== "approved" ||
        !listing.expiresAt
    ) {
        return false;
    }

    const expiresAt =
        getDateFromFirestore(
            listing.expiresAt
        );

    if (!expiresAt) {
        return false;
    }

    return (
        expiresAt.getTime() <=
        Date.now()
    );
};

const formatDate = (value) => {
    const date = getDateFromFirestore(value);

    if (!date) {
        return "Дата не вказана";
    }

    return new Intl.DateTimeFormat("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};



const calculateExtendedDate = (
    baseDate,
    extension
) => {
    const newDate = new Date(baseDate);

    switch (extension) {
        case "7-days":
            newDate.setDate(
                newDate.getDate() + 7
            );
            break;

        case "14-days":
            newDate.setDate(
                newDate.getDate() + 14
            );
            break;

        case "1-month":
            newDate.setMonth(
                newDate.getMonth() + 1
            );
            break;

        case "1.5-months":
            /*
             * 1.5 місяці трактуємо
             * як 45 днів.
             */
            newDate.setDate(
                newDate.getDate() + 45
            );
            break;

        case "2-months":
            newDate.setMonth(
                newDate.getMonth() + 2
            );
            break;

        case "3-months":
            newDate.setMonth(
                newDate.getMonth() + 3
            );
            break;

        case "6-months":
            newDate.setMonth(
                newDate.getMonth() + 6
            );
            break;

        default:
            return null;
    }

    return newDate;
};
const calculateShortenedDate = (
    baseDate,
    extension
) => {
    const newDate = new Date(baseDate);

    switch (extension) {
        case "30-minutes":
            newDate.setMinutes(
                newDate.getMinutes() - 30
            );
            break;

        case "1-hour":
            newDate.setHours(
                newDate.getHours() - 1
            );
            break;

        case "1-day":
            newDate.setDate(
                newDate.getDate() - 1
            );
            break;

        case "7-days":
            newDate.setDate(
                newDate.getDate() - 7
            );
            break;

        case "14-days":
            newDate.setDate(
                newDate.getDate() - 14
            );
            break;

        case "1-month":
            newDate.setMonth(
                newDate.getMonth() - 1
            );
            break;

        case "1.5-months":
            newDate.setDate(
                newDate.getDate() - 45
            );
            break;

        case "2-months":
            newDate.setMonth(
                newDate.getMonth() - 2
            );
            break;

        case "3-months":
            newDate.setMonth(
                newDate.getMonth() - 3
            );
            break;

        case "6-months":
            newDate.setMonth(
                newDate.getMonth() - 6
            );
            break;

        default:
            return null;
    }

    return newDate;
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
            value: mainContact.trim(),
            type: "contact",
        });
    }

    const additionalContacts =
        listing.additionalContacts || {};

    const contactConfig = {
        instagram: {
            label: "Instagram",
            type: "link",
        },
        telegram: {
            label: "Telegram",
            type: "contact",
        },
        viber: {
            label: "Viber",
            type: "contact",
        },
        tiktok: {
            label: "TikTok",
            type: "link",
        },
        whatsapp: {
            label: "WhatsApp",
            type: "contact",
        },
        facebook: {
            label: "Facebook",
            type: "link",
        },
    };

    Object.entries(contactConfig).forEach(
        ([key, config]) => {
            const value =
                additionalContacts[key];

            if (
                typeof value !== "string" ||
                !value.trim()
            ) {
                return;
            }

            contacts.push({
                key,
                label: config.label,
                value: value.trim(),
                type: config.type,
            });
        }
    );

    const groupedContacts = [];

    contacts.forEach((contact) => {
        const normalizedValue =
            contact.type === "contact"
                ? contact.value.replace(/\D/g, "")
                : contact.value
                    .toLowerCase()
                    .replace(/\/+$/, "");

        const existingGroup =
            groupedContacts.find(
                (group) =>
                    group.normalizedValue ===
                    normalizedValue
            );

        if (existingGroup) {
            existingGroup.labels.push(
                contact.label
            );
            return;
        }

        groupedContacts.push({
            key: contact.key,
            labels: [contact.label],
            value: contact.value,
            type: contact.type,
            normalizedValue,
        });
    });

    return groupedContacts;
};
const getRemainingTime = (expiresAt) => {
    const expirationDate =
        getDateFromFirestore(expiresAt);

    if (!expirationDate) {
        return null;
    }

    const difference =
        expirationDate.getTime() -
        Date.now();

    if (difference <= 0) {
        return null;
    }

    const totalMinutes =
        Math.floor(
            difference / (1000 * 60)
        );

    const days =
        Math.floor(
            totalMinutes /
            (60 * 24)
        );

    const hours =
        Math.floor(
            (totalMinutes %
                (60 * 24)) /
            60
        );

    const minutes =
        totalMinutes % 60;

    return {
        days,
        hours,
        minutes,
    };
};
const createAdminLogSafely = async (payload) => {
    try {
        await createAdminLog(payload);
    } catch (error) {
        console.error(
            "Дію виконано, але не вдалося створити адміністративний лог:",
            error
        );
    }
};

const invalidateListingCaches = (
    listing,
    clearAllHome = false
) => {
    // Очищення кешу власних оголошень

    const uid =
        listing.author?.uid ||
        listing.partnerUid;

    try {
        if (uid) {
            localStorage.removeItem(
                `rboard:user-listings:v1:${uid}`
            );
        }
    } catch {
        // localStorage може бути недоступним
    }

    // Очищення публічного кешу

    if (clearAllHome) {
        invalidateHomeListingsCache();
    } else {
        invalidateHomeListingCache(listing.id);
    }
};
const AdminListings = () => {
    const expireOldListingsPromiseRef = useRef(null);
    const loadingMoreRef = useRef(false);
    const requestVersionRef = useRef(0);

    const searchBufferRef = useRef([]);
    const searchCursorRef = useRef(null);
    const searchHasMoreRef = useRef(true);
    const navigate = useNavigate();
    const [listings, setListings] = useState([]);
    const [totalListings, setTotalListings] = useState(null);
    const [listingsViewMode, setListingsViewMode] = useState(() => {
        try {
            const savedMode = localStorage.getItem(
                "rboard:admin-listings:view-mode"
            );

            return savedMode === "table"
                ? "table"
                : "cards";

        } catch {
            return "cards";
        }
    });
    const [facebookListing, setFacebookListing] = useState(null);
    const [selectedListingId, setSelectedListingId] =
        useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [loadingMore, setLoadingMore] =
        useState(false);

    const [lastDocument, setLastDocument] =
        useState(null);

    const [hasMoreListings, setHasMoreListings] =
        useState(true);

    const [debouncedSearch, setDebouncedSearch] =
        useState("");
    const [search, setSearch] = useState("");
    const normalizedSearch =
        normalizeSearchText(debouncedSearch);

    const effectiveSearch =
        normalizedSearch.length >= MIN_SEARCH_LENGTH
            ? normalizedSearch
            : "";
    useEffect(() => {
        try {
            localStorage.setItem(
                "rboard:admin-listings:view-mode",
                listingsViewMode
            );
        } catch {
            // localStorage може бути недоступним
        }
    }, [listingsViewMode]);
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setDebouncedSearch(
                search.trim()
            );
        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [search]);
    const [typeFilter, setTypeFilter] = useState("all");
    const [partnerFilter, setPartnerFilter] = useState("all");
    const [statusFilter, setStatusFilter] =
        useState("all");

    const [authorizationFilter, setAuthorizationFilter] =
        useState("all");

    const [cityFilter, setCityFilter] = useState("all");

    const [sortOrder, setSortOrder] =
        useState("newest");

    const [updatingId, setUpdatingId] =
        useState(null);
    const [cancellationListing, setCancellationListing] =
        useState(null);
    const [deletingId, setDeletingId] =
        useState(null);
    const [extendingId, setExtendingId] =
        useState(null);
    const [shorteningId, setShorteningId] =
        useState(null);

    useEffect(() => {
        let active = true;

        const loadTotalListings = async () => {
            try {
                const snapshot = await getCountFromServer(
                    collection(db, "listings")
                );

                if (active) {
                    setTotalListings(snapshot.data().count);
                }

            } catch (error) {
                console.error(
                    "Помилка отримання кількості оголошень:",
                    error
                );
            }
        };

        loadTotalListings();

        return () => {
            active = false;
        };
    }, []);
    const getSortConfig = () => {
        switch (sortOrder) {
            case "oldest":
                return {
                    field: "createdAt",
                    direction: "asc",
                };

            case "alphabetical-asc":
                return {
                    field: "title",
                    direction: "asc",
                };

            case "alphabetical-desc":
                return {
                    field: "title",
                    direction: "desc",
                };

            case "views-desc":
                return {
                    field: "views",
                    direction: "desc",
                };

            case "views-asc":
                return {
                    field: "views",
                    direction: "asc",
                };

            case "newest":
            default:
                return {
                    field: "createdAt",
                    direction: "desc",
                };
        }
    };

    const buildListingsQuery = (
        lastVisibleDocument = null
    ) => {
        const constraints = [];

        if (
            statusFilter !== "all" &&
            statusFilter !== "expired"
        ) {
            constraints.push(
                where(
                    "status",
                    "==",
                    statusFilter
                )
            );
        }

        if (statusFilter === "expired") {
            constraints.push(
                where(
                    "status",
                    "==",
                    "expired"
                )
            );
        }

        if (typeFilter !== "all") {
            constraints.push(
                where(
                    "type",
                    "==",
                    typeFilter
                )
            );
        }
        if (partnerFilter === "partner") {
            constraints.push(
                where("listingKind", "==", "partner")
            );
        }
        if (cityFilter !== "all") {
            constraints.push(
                where(
                    "city.name",
                    "==",
                    cityFilter
                )
            );
        }

        if (
            authorizationFilter ===
            "authenticated"
        ) {
            constraints.push(
                where(
                    "author.isAuthenticated",
                    "==",
                    true
                )
            );
        }

        if (
            authorizationFilter ===
            "guest"
        ) {
            constraints.push(
                where(
                    "author.isAuthenticated",
                    "==",
                    false
                )
            );
        }

        const sortConfig =
            getSortConfig();

        constraints.push(
            orderBy(
                sortConfig.field,
                sortConfig.direction
            )
        );

        if (lastVisibleDocument) {
            constraints.push(
                startAfter(
                    lastVisibleDocument
                )
            );
        }

        constraints.push(
            limit(LISTINGS_PER_PAGE)
        );

        return query(
            collection(db, "listings"),
            ...constraints
        );
    };

    const addSearchFilters = (
        constraints
    ) => {
        if (
            statusFilter !== "all" &&
            statusFilter !== "expired"
        ) {
            constraints.push(
                where(
                    "status",
                    "==",
                    statusFilter
                )
            );
        }

        if (statusFilter === "expired") {
            constraints.push(
                where(
                    "status",
                    "==",
                    "expired"
                )
            );
        }

        if (typeFilter !== "all") {
            constraints.push(
                where(
                    "type",
                    "==",
                    typeFilter
                )
            );
        }
        if (partnerFilter === "partner") {
            constraints.push(
                where("listingKind", "==", "partner")
            );
        }
        if (cityFilter !== "all") {
            constraints.push(
                where(
                    "city.name",
                    "==",
                    cityFilter
                )
            );
        }

        if (
            authorizationFilter ===
            "authenticated"
        ) {
            constraints.push(
                where(
                    "author.isAuthenticated",
                    "==",
                    true
                )
            );
        }

        if (
            authorizationFilter ===
            "guest"
        ) {
            constraints.push(
                where(
                    "author.isAuthenticated",
                    "==",
                    false
                )
            );
        }

        return constraints;
    };

    const buildSearchQuery = (
        lastVisibleDocument = null
    ) => {

        const words = effectiveSearch
            .split(" ")
            .filter(Boolean);

        const anchor = [...words].sort(
            (a, b) => b.length - a.length
        )[0];

        if (!anchor) {
            return null;
        }

        const constraints = [
            where(
                "searchTokens",
                "array-contains",
                anchor
            ),
        ];

        // Застосовуємо наявні адміністративні фільтри

        addSearchFilters(constraints);

        // Застосовуємо вибране сортування

        const sortConfig = getSortConfig();

        constraints.push(
            orderBy(
                sortConfig.field,
                sortConfig.direction
            )
        );

        // Пагінація

        if (lastVisibleDocument) {
            constraints.push(
                startAfter(lastVisibleDocument)
            );
        }

        constraints.push(
            limit(SEARCH_BATCH_SIZE)
        );

        return query(
            collection(db, "listings"),
            ...constraints
        );
    };
    const matchesSearch = (listingDocument) => {

        const data = listingDocument.data();

        const words = effectiveSearch
            .split(" ")
            .filter(Boolean);

        const tokens = Array.isArray(data.searchTokens)
            ? data.searchTokens
            : [];

        return words.every((word) =>
            tokens.includes(word)
        );
    };
    const fetchSearchPage = async (version) => {

        const found = [];

        let cursor = searchCursorRef.current;
        let buffer = [...searchBufferRef.current];
        let hasMore = searchHasMoreRef.current;

        let checkedCandidates = 0;

        while (
            found.length < LISTINGS_PER_PAGE &&
            checkedCandidates < MAX_SEARCH_CANDIDATES
        ) {

            if (buffer.length === 0) {

                if (!hasMore) {
                    break;
                }

                const searchQuery =
                    buildSearchQuery(cursor);

                if (!searchQuery) {
                    hasMore = false;
                    break;
                }

                const snapshot =
                    await getDocs(searchQuery);

                if (
                    version !== requestVersionRef.current
                ) {
                    return null;
                }

                buffer = [...snapshot.docs];

                if (snapshot.docs.length > 0) {

                    cursor = snapshot.docs[
                        snapshot.docs.length - 1
                    ];

                }

                hasMore =
                    snapshot.docs.length === SEARCH_BATCH_SIZE;

                if (snapshot.empty) {
                    break;
                }
            }

            while (
                buffer.length > 0 &&
                found.length < LISTINGS_PER_PAGE &&
                checkedCandidates < MAX_SEARCH_CANDIDATES
            ) {

                const listingDocument = buffer.shift();

                checkedCandidates++;

                if (matchesSearch(listingDocument)) {

                    found.push({
                        ...listingDocument.data(),
                        id: listingDocument.id,
                    });

                }
            }
        }

        if (
            version !== requestVersionRef.current
        ) {
            return null;
        }

        searchCursorRef.current = cursor;
        searchBufferRef.current = buffer;
        searchHasMoreRef.current = hasMore;

        return {
            listings: found,

            hasMore:
                buffer.length > 0 || hasMore,
        };
    };
    const expireOldListings = async () => {
        try {
            const expiredQuery = query(
                collection(db, "listings"),
                where(
                    "status",
                    "==",
                    "approved"
                ),
                where(
                    "expiresAt",
                    "<=",
                    Timestamp.now()
                ),
                orderBy(
                    "expiresAt",
                    "asc"
                ),
                limit(EXPIRED_BATCH_SIZE)
            );

            const snapshot =
                await getDocs(
                    expiredQuery
                );

            if (snapshot.empty) {
                return;
            }

            await Promise.all(
                snapshot.docs.map(
                    async (listingDocument) => {
                        await updateDoc(
                            doc(
                                db,
                                "listings",
                                listingDocument.id
                            ),
                            {
                                status: "expired",
                                updatedAt: serverTimestamp(),
                            }
                        );

                        // Очищення кешу простроченого оголошення

                        invalidateListingCaches({
                            ...listingDocument.data(),
                            id: listingDocument.id,
                        });
                    }
                )
            );

        } catch (error) {
            console.error(
                "Помилка автоматичного завершення оголошень:",
                error
            );
        }
    };

    const loadListings = async (version) => {

        setLoading(true);
        setLoadError("");

        setListings([]);
        setLastDocument(null);
        setHasMoreListings(false);

        try {

            // Перевірка прострочених оголошень лише один раз

            if (!expireOldListingsPromiseRef.current) {

                expireOldListingsPromiseRef.current =
                    expireOldListings();

            }

            await expireOldListingsPromiseRef.current;

            if (
                version !== requestVersionRef.current
            ) {
                return;
            }

            // ПОШУК ЗА ТОКЕНАМИ

            if (effectiveSearch) {

                const result =
                    await fetchSearchPage(version);

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                setListings(result.listings);

                setHasMoreListings(result.hasMore);

                return;
            }

            // ЗВИЧАЙНЕ ЗАВАНТАЖЕННЯ

            const snapshot =
                await getDocs(
                    buildListingsQuery()
                );

            if (
                version !== requestVersionRef.current
            ) {
                return;
            }

            const receivedListings =
                snapshot.docs.map(
                    (listingDocument) => ({
                        ...listingDocument.data(),
                        id: listingDocument.id,
                    })
                );

            setListings(receivedListings);

            setLastDocument(
                snapshot.docs[
                snapshot.docs.length - 1
                ] || null
            );

            setHasMoreListings(
                snapshot.docs.length ===
                LISTINGS_PER_PAGE
            );

        } catch (error) {

            if (
                version !== requestVersionRef.current
            ) {
                return;
            }

            console.error(
                "Помилка завантаження оголошень:",
                error
            );

            setListings([]);

            setLoadError(
                "Не вдалося завантажити оголошення."
            );

        } finally {

            if (
                version === requestVersionRef.current
            ) {
                setLoading(false);
            }

        }
    };

    const loadMoreListings = async () => {

        if (
            loadingMoreRef.current ||
            loading ||
            !hasMoreListings
        ) {
            return;
        }

        if (!effectiveSearch && !lastDocument) {
            return;
        }

        const version = requestVersionRef.current;

        loadingMoreRef.current = true;

        setLoadingMore(true);
        setLoadError("");

        try {

            // ПАГІНАЦІЯ ПОШУКУ

            if (effectiveSearch) {

                const result =
                    await fetchSearchPage(version);

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                setListings((currentListings) => {

                    const existingIds = new Set(
                        currentListings.map(
                            (item) => item.id
                        )
                    );

                    return [
                        ...currentListings,
                        ...result.listings.filter(
                            (item) =>
                                !existingIds.has(item.id)
                        ),
                    ];

                });

                setHasMoreListings(result.hasMore);

                return;
            }

            // ЗВИЧАЙНА ПАГІНАЦІЯ

            const snapshot =
                await getDocs(
                    buildListingsQuery(lastDocument)
                );

            if (
                version !== requestVersionRef.current
            ) {
                return;
            }

            const receivedListings =
                snapshot.docs.map(
                    (listingDocument) => ({
                        ...listingDocument.data(),
                        id: listingDocument.id,
                    })
                );

            setListings((currentListings) => {

                const existingIds = new Set(
                    currentListings.map(
                        (item) => item.id
                    )
                );

                return [
                    ...currentListings,
                    ...receivedListings.filter(
                        (item) =>
                            !existingIds.has(item.id)
                    ),
                ];

            });

            setLastDocument(
                snapshot.docs[
                snapshot.docs.length - 1
                ] || null
            );

            setHasMoreListings(
                snapshot.docs.length ===
                LISTINGS_PER_PAGE
            );

        } catch (error) {

            if (
                version !== requestVersionRef.current
            ) {
                return;
            }

            console.error(
                "Помилка завантаження наступних оголошень:",
                error
            );

            setLoadError(
                "Не вдалося завантажити наступні оголошення."
            );

        } finally {

            if (
                version === requestVersionRef.current
            ) {

                loadingMoreRef.current = false;

                setLoadingMore(false);

            }

        }
    };

    useEffect(() => {

        requestVersionRef.current += 1;

        const version = requestVersionRef.current;

        searchBufferRef.current = [];
        searchCursorRef.current = null;
        searchHasMoreRef.current = true;

        loadingMoreRef.current = false;

        setLoadingMore(false);

        loadListings(version);

        return () => {
            requestVersionRef.current += 1;
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        typeFilter,
        partnerFilter,
        statusFilter,
        authorizationFilter,
        cityFilter,
        sortOrder,
        effectiveSearch,
    ]);

    const filteredListings =
        listings;
    const selectedListing = listings.find(
        (listing) => listing.id === selectedListingId
    ) || null;


    const resetFilters = () => {
        setSearch("");
        setTypeFilter("all");
        setPartnerFilter("all");
        setStatusFilter("all");
        setAuthorizationFilter("all");
        setCityFilter("all");
        setSortOrder("newest");
    };
    const notifyTelegramUsers = async (
        listingId
    ) => {
        try {
            const response =
                await fetch(
                    "/.netlify/functions/notify-users",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",
                        },

                        body:
                            JSON.stringify({
                                listingId,
                            }),
                    }
                );

            const result =
                await response.json();

            if (!response.ok) {
                console.error(
                    "Помилка Telegram-розсилки:",
                    result
                );

                return;
            }

            console.log(
                "Telegram-розсилка:",
                result
            );
        } catch (error) {

            console.error(
                "Не вдалося надіслати Telegram-сповіщення:",
                error
            );
        }
    };
    const handleStatusChange = async (
        listing,
        newStatus,
        rejectionReason = null
    ) => {
        if (
            !newStatus ||
            newStatus === listing.status
        ) {
            return;
        }
        if (
            ["partner_terminated", "partner_paused"]
                .includes(listing.status)
        ) {
            Toast.fire({
                icon: "warning",
                title: "Зміна статусу недоступна",
                text: "Спочатку відновіть партнерство.",
            });

            return;
        }
        // Для скасування спочатку відкриваємо
        // модалку вибору причини.

        if (
            newStatus === "cancelled" &&
            rejectionReason === null
        ) {
            setCancellationListing(listing);
            return;
        }

        if (
            newStatus === "cancelled" &&
            !rejectionReason?.trim()
        ) {
            return false;
        }
        const selectedStatus =
            STATUS_OPTIONS.find(
                (status) =>
                    status.value === newStatus
            );

        const confirmation =
            newStatus === "cancelled"
                ? {
                    isConfirmed: true,
                    value: 0,
                }
                : await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                    icon: "question",
                    title: "Змінити статус?",

                    html: `
        <p style="line-height: 1.6;">
            Оголошення
            <strong>«${listing.title || "Без назви"}»</strong>
            отримає статус
            <strong>«${selectedStatus?.label || newStatus}»</strong>.
        </p>
    `,

                    // Галочка тільки під час публікації
                    ...(newStatus === "approved" &&
                        listing.status !== "approved"
                        ? {
                            input: "checkbox",
                            inputValue: 0,
                            inputPlaceholder:
                                "Надіслати сповіщення користувачам Telegram",
                        }
                        : {}),

                    showCancelButton: true,
                    confirmButtonText: "Так, змінити",
                    cancelButtonText: "Скасувати",
                    confirmButtonColor: "#2563eb",
                    cancelButtonColor: "#64748b",
                    reverseButtons: true,
                });

        if (!confirmation.isConfirmed) {
            return;
        }

        setUpdatingId(listing.id);

        try {
            const listingRef = doc(
                db,
                "listings",
                listing.id
            );

            const updateData = {
                status: newStatus,
                updatedAt: serverTimestamp(),
                "moderation.reviewedAt":
                    serverTimestamp(),
            };

            if (newStatus === "approved") {
                const approvedAt = new Date();

                const existingExpiresAt =
                    getDateFromFirestore(
                        listing.expiresAt
                    );

                const hasFutureExpiration =
                    existingExpiresAt &&
                    existingExpiresAt.getTime() >
                    approvedAt.getTime();

                const expiresAt =
                    hasFutureExpiration
                        ? existingExpiresAt
                        : new Date(
                            approvedAt.getTime() +
                            LISTING_LIFETIME_DAYS *
                            24 *
                            60 *
                            60 *
                            1000
                        );

                updateData.approvedAt =
                    Timestamp.fromDate(
                        approvedAt
                    );

                updateData.expiresAt =
                    Timestamp.fromDate(
                        expiresAt
                    );

                updateData[
                    "moderation.rejectionReason"
                ] = null;

                updateData.searchTokens =
                    buildListingSearchTokens(listing);
                if (
                    !listing.listingKind &&
                    !listing.partnerUid &&
                    !listing.partnerType &&
                    !listing.realEstate
                ) {
                    updateData.listingKind = "standard";
                }
            }

            if (newStatus === "cancelled") {
                updateData.approvedAt = null;
                updateData.expiresAt = null;

                updateData["moderation.rejectionReason"] =
                    rejectionReason.trim();

                updateData["moderation.reviewedBy"] =
                    auth.currentUser?.uid || null;
            }

            if (newStatus === "pending") {
                updateData.approvedAt = null;
                updateData.expiresAt = null;

                updateData[
                    "moderation.reviewedAt"
                ] = null;

                updateData[
                    "moderation.rejectionReason"
                ] = null;
            }

            if (listing.listingKind === "partner") {
                await runTransaction(db, async (transaction) => {

                    const listingSnapshot =
                        await transaction.get(listingRef);

                    const currentListing = listingSnapshot.data();

                    if (
                        !currentListing ||
                        currentListing.status !== listing.status ||
                        ["partner_terminated", "partner_paused"]
                            .includes(currentListing.status)
                    ) {
                        throw new Error(
                            "Статус оголошення змінився. Оновіть сторінку."
                        );
                    }

                    const partnerSnapshot = await transaction.get(
                        doc(
                            db,
                            "partners",
                            currentListing.partnerUid
                        )
                    );

                    const partner = partnerSnapshot.data();

                    if (
                        partner?.active !== true ||
                        partner?.partnershipOperation
                    ) {
                        throw new Error(
                            "Партнерство неактивне або оновлюється."
                        );
                    }
                    if (
                        partner.partnershipStatus === "paused" &&
                        newStatus === "approved"
                    ) {
                        throw new Error(
                            "Публікація недоступна до зняття паузи партнерства."
                        );
                    }
                    transaction.update(listingRef, updateData);
                });
            } else {
                await updateDoc(listingRef, updateData);
            }

            // Очищення кешу після зміни статусу

            invalidateListingCaches(
                listing,
                newStatus === "approved"
            );

            // Одразу оновлюємо оголошення в інтерфейсі
            setListings((previousListings) =>
                previousListings.map((item) =>
                    item.id === listing.id
                        ? {
                            ...item,
                            status: newStatus,
                            moderation: {
                                ...item.moderation,

                                ...(updateData["moderation.rejectionReason"] !== undefined
                                    ? {
                                        rejectionReason:
                                            updateData["moderation.rejectionReason"],
                                    }
                                    : {}),

                                ...(newStatus === "cancelled"
                                    ? {
                                        reviewedBy:
                                            updateData["moderation.reviewedBy"],
                                    }
                                    : {}),
                            },
                            approvedAt:
                                updateData.approvedAt !== undefined
                                    ? updateData.approvedAt
                                    : item.approvedAt,
                            expiresAt:
                                updateData.expiresAt !== undefined
                                    ? updateData.expiresAt
                                    : item.expiresAt,
                        }
                        : item
                )
            );
            /*
 * Якщо оголошення щойно
 * опубліковано та поставлено галочку — повідомляємо
 * користувачів Telegram-бота.
 */
            // Надсилаємо Telegram тільки якщо адмін поставив галочку
            if (
                newStatus === "approved" &&
                listing.status !== "approved" &&
                confirmation.value === 1
            ) {
                await notifyTelegramUsers(listing.id);
            }
            let logAction =
                ADMIN_LOG_ACTIONS.LISTING_UPDATED;

            let logTitle =
                "Змінено статус оголошення";

            if (newStatus === "approved") {
                logAction =
                    ADMIN_LOG_ACTIONS.LISTING_APPROVED;

                logTitle =
                    "Схвалено оголошення";
            }

            if (newStatus === "cancelled") {
                logAction =
                    ADMIN_LOG_ACTIONS.LISTING_REJECTED;

                logTitle =
                    "Скасовано оголошення";
            }

            await createAdminLogSafely({
                action: logAction,

                category: "listings",

                title: logTitle,

                description:
                    `«${listing.title || "Без назви"}»: ` +
                    `${getStatusData(listing.status).label} → ` +
                    `${selectedStatus?.label || newStatus}`,

                targetId:
                    listing.id,

                targetName:
                    listing.title || "Без назви",
            });
            Toast.fire({
                icon: "success",
                title: "Статус змінено",
                text: `Новий статус: ${selectedStatus?.label || newStatus}`,
            });
            return true;
        } catch (error) {
            console.error(
                "Помилка зміни статусу:",
                error
            );

            Toast.fire({
                icon: "error",
                title: "Не вдалося змінити статус",
                text: "Перевірте з’єднання та права доступу.",
                timer: 4000,
            });
            return false;
        } finally {
            setUpdatingId(null);
        }
    };

    const updateListingTermSafely = async (
        listing,
        listingRef,
        updateData
    ) => {

        if (listing.listingKind !== "partner") {
            await updateDoc(listingRef, updateData);
            return;
        }

        await runTransaction(db, async (transaction) => {

            const listingSnapshot =
                await transaction.get(listingRef);

            const currentListing =
                listingSnapshot.data();

            if (
                !currentListing ||
                currentListing.status !== listing.status ||
                currentListing.expiresAt?.toMillis?.() !==
                listing.expiresAt?.toMillis?.() ||
                ["partner_terminated", "partner_paused"]
                    .includes(currentListing.status)
            ) {
                throw new Error(
                    "Оголошення змінилося. Оновіть сторінку."
                );
            }

            const partnerSnapshot =
                await transaction.get(
                    doc(
                        db,
                        "partners",
                        currentListing.partnerUid
                    )
                );

            const partner = partnerSnapshot.data();

            if (
                partner?.active !== true ||
                partner?.partnershipOperation ||
                partner?.partnershipStatus === "paused"
            ) {
                throw new Error(
                    "Зміна терміну недоступна через стан партнерства."
                );
            }

            transaction.update(
                listingRef,
                updateData
            );
        });
    };
    const handleExtendListing = async (
        listing,
        extension
    ) => {
        if (!extension) {
            return;
        }

        const selectedExtension =
            EXTENSION_OPTIONS.find(
                (option) =>
                    option.value === extension
            );

        if (!selectedExtension) {
            return;
        }

        /*
         * Продовжувати можна тільки
         * опубліковані оголошення.
         */
        const canExtend =
            listing.status === "approved" ||
            listing.status === "expired";

        if (!canExtend) {
            Toast.fire({
                icon: "warning",
                title: "Неможливо продовжити термін",
                text: "Доступно лише для опублікованих або прострочених оголошень.",
                timer: 4000,
            });

            return;
        }

        const oldExpiresAt =
            getDateFromFirestore(
                listing.expiresAt
            );

        const now = new Date();

        /*
         * Якщо термін ще не завершився —
         * додаємо час до існуючого expiresAt.
         *
         * Якщо вже завершився —
         * рахуємо новий термін від зараз.
         */
        const baseDate =
            oldExpiresAt &&
                oldExpiresAt.getTime() >
                now.getTime()
                ? oldExpiresAt
                : now;

        const newExpiresAt =
            calculateExtendedDate(
                baseDate,
                extension
            );

        if (!newExpiresAt) {
            return;
        }

        const confirmation =
            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "question",

                title:
                    "Продовжити термін?",

                html: `
                <div style="line-height:1.7">
                    Оголошення
                    <strong>
                        «${listing.title || "Без назви"}»
                    </strong>

                    <br><br>

                    Продовжити на:
                    <strong>
                        ${selectedExtension.label}
                    </strong>

                    <br>

                    Новий термін:
                    <strong>
                        ${formatDate(newExpiresAt)}
                    </strong>
                </div>
            `,

                showCancelButton: true,

                confirmButtonText:
                    "Так, продовжити",

                cancelButtonText:
                    "Скасувати",

                confirmButtonColor:
                    "#2563eb",

                cancelButtonColor:
                    "#64748b",

                reverseButtons: true,
            });

        if (!confirmation.isConfirmed) {
            return;
        }

        setExtendingId(listing.id);

        try {
            const listingRef = doc(
                db,
                "listings",
                listing.id
            );

            const wasExpired =
                listing.status === "expired";

            await updateListingTermSafely(
                listing,
                listingRef,
                {
                    expiresAt:
                        Timestamp.fromDate(
                            newExpiresAt
                        ),

                    status: wasExpired
                        ? "pending"
                        : "approved",

                    updatedAt:
                        serverTimestamp(),

                    ...(wasExpired
                        ? {
                            approvedAt: null,

                            "moderation.reviewedAt":
                                null,

                            "moderation.rejectionReason":
                                null,
                        }
                        : {}),
                }
            );
            // Очищення кешу після продовження терміну

            invalidateListingCaches(
                listing,
                !wasExpired &&
                (
                    !oldExpiresAt ||
                    oldExpiresAt.getTime() <= now.getTime()
                )
            );
            // Оновлюємо термін дії та статус у React
            setListings((previousListings) =>
                previousListings.map((item) =>
                    item.id === listing.id
                        ? {
                            ...item,
                            expiresAt: Timestamp.fromDate(newExpiresAt),
                            status: wasExpired
                                ? "pending"
                                : "approved",
                            ...(wasExpired
                                ? { approvedAt: null }
                                : {}),
                        }
                        : item
                )
            );
            await createAdminLogSafely({
                action:
                    ADMIN_LOG_ACTIONS.LISTING_UPDATED,

                category:
                    "listings",

                title:
                    "Продовжено термін оголошення",

                description:
                    `«${listing.title || "Без назви"}» — ` +
                    `продовжено на ${selectedExtension.label}. ` +
                    `Новий термін: ${formatDate(newExpiresAt)}.`,

                targetId:
                    listing.id,

                targetName:
                    listing.title || "Без назви",
            });
            Toast.fire({
                icon: "success",
                title: "Термін продовжено",
                text: `Активне до: ${formatDate(newExpiresAt)}`,
            });

        } catch (error) {
            console.error(
                "Помилка продовження терміну:",
                error
            );

            Toast.fire({
                icon: "error",
                title: "Не вдалося продовжити термін",
                text: "Перевірте з’єднання та права доступу.",
                timer: 4000,
            });

        } finally {
            setExtendingId(null);
        }
    };

    const handleShortenListing = async (
        listing,
        extension
    ) => {
        if (!extension) {
            return;
        }

        const selectedExtension =
            SHORTEN_OPTIONS.find(
                (option) =>
                    option.value === extension
            );

        if (!selectedExtension) {
            return;
        }

        if (listing.status !== "approved") {
            Toast.fire({
                icon: "warning",
                title: "Оголошення не опубліковане",
                text: "Скорочення доступне лише для активних оголошень.",
            });

            return;
        }

        const oldExpiresAt =
            getDateFromFirestore(
                listing.expiresAt
            );

        if (!oldExpiresAt) {
            Toast.fire({
                icon: "warning",
                title: "Термін не вказаний",
                text: "У цього оголошення немає дати завершення.",
            });

            return;
        }

        const now = new Date();

        if (
            oldExpiresAt.getTime() <=
            now.getTime()
        ) {
            Toast.fire({
                icon: "warning",
                title: "Термін уже закінчився",
                text: "Неможливо скоротити термін простроченого оголошення.",
            });

            return;
        }

        const newExpiresAt =
            calculateShortenedDate(
                oldExpiresAt,
                extension
            );

        if (!newExpiresAt) {
            return;
        }

        const willExpire =
            newExpiresAt.getTime() <=
            now.getTime();

        if (willExpire) {
            newExpiresAt.setTime(
                now.getTime()
            );
        }

        const confirmation =
            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "question",
                title: "Скоротити термін?",
                html: `
                <div style="line-height:1.7">
                    Оголошення
                    <strong>
                        «${listing.title || "Без назви"}»
                    </strong>

                    <br><br>

                    Скоротити на:
                    <strong>
                        ${selectedExtension.label}
                    </strong>

                    <br>

                    Поточний термін:
                    <strong>
                        ${formatDate(oldExpiresAt)}
                    </strong>

                    <br>

                    Новий термін:
                    <strong>
                        ${formatDate(newExpiresAt)}
                    </strong>
                </div>
            `,
                showCancelButton: true,
                confirmButtonText:
                    "Так, скоротити",
                cancelButtonText: "Скасувати",
                confirmButtonColor: "#dc2626",
                cancelButtonColor: "#64748b",
                reverseButtons: true,
            });

        if (!confirmation.isConfirmed) {
            return;
        }

        setShorteningId(listing.id);

        try {
            const listingRef = doc(
                db,
                "listings",
                listing.id
            );

            await updateListingTermSafely(
                listing,
                listingRef,
                {
                    expiresAt:
                        Timestamp.fromDate(
                            newExpiresAt
                        ),

                    ...(willExpire && {
                        status: "expired",
                    }),

                    updatedAt:
                        serverTimestamp(),
                }
            );
            // Очищення кешу після скорочення терміну

            invalidateListingCaches(listing);
            // Оновлюємо дату та статус без перезавантаження
            setListings((previousListings) =>
                previousListings.map((item) =>
                    item.id === listing.id
                        ? {
                            ...item,
                            expiresAt: Timestamp.fromDate(newExpiresAt),
                            status: willExpire
                                ? "expired"
                                : item.status,
                        }
                        : item
                )
            );
            await createAdminLogSafely({
                action:
                    ADMIN_LOG_ACTIONS.LISTING_UPDATED,

                category:
                    "listings",

                title:
                    willExpire
                        ? "Завершено термін оголошення"
                        : "Скорочено термін оголошення",

                description:
                    `«${listing.title || "Без назви"}» — ` +
                    `скорочено на ${selectedExtension.label}. ` +
                    `Новий термін: ${formatDate(newExpiresAt)}.`,

                targetId:
                    listing.id,

                targetName:
                    listing.title || "Без назви",
            });
            Toast.fire({
                icon: "success",
                title: "Термін скорочено",
                text: `Активне до: ${formatDate(newExpiresAt)}`,
            });
        } catch (error) {
            console.error(
                "Помилка скорочення терміну:",
                error
            );

            Toast.fire({
                icon: "error",
                title: "Не вдалося скоротити термін",
                text: "Перевірте з’єднання та права доступу.",
                timer: 4000,
            });
        } finally {
            setShorteningId(null);
        }
    };



    const handleDeleteListing = async (listing) => {
        const confirmation = await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
            icon: "warning",
            title: "Видалити оголошення?",
            html: `
            <p style="line-height: 1.6;">
                Оголошення
                <strong>«${listing.title || "Без назви"}»</strong>
                буде повністю видалено.
            </p>
        `,
            showCancelButton: true,
            confirmButtonText: "Так, видалити",
            cancelButtonText: "Не видаляти",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true,
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        setDeletingId(listing.id);

        try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error("Необхідна авторизація.");
            }

            const idToken = await currentUser.getIdToken();

            const response = await fetch(
                "/.netlify/functions/delete-listing",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${idToken}`,
                    },
                    body: JSON.stringify({
                        listingId: listing.id,
                    }),
                }
            );

            let result = null;

            try {
                result = await response.json();
            } catch {
                result = null;
            }

            if (!response.ok) {
                throw new Error(
                    result?.message ||
                    "Не вдалося видалити оголошення."
                );
            }

            // Очищення кешу видаленого оголошення

            invalidateListingCaches(listing);

            // Одразу прибираємо видалене оголошення


            setListings((previous) =>
                previous.filter((item) => item.id !== listing.id)
            );
            setTotalListings((previous) =>
                previous === null
                    ? null
                    : Math.max(0, previous - 1)
            );
            await createAdminLogSafely({
                action: ADMIN_LOG_ACTIONS.LISTING_DELETED,
                category: "listings",
                title: "Видалено оголошення",
                description: `«${listing.title || "Без назви"}»`,
                targetId: listing.id,
                targetName: listing.title || "Без назви",
            });

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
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
                "Помилка видалення:",
                error
            );

            Toast.fire({
                icon: "error",
                title: "Не вдалося видалити",
                text: error?.message || "Сталася помилка.",
                timer: 5000,
            });
        } finally {
            setDeletingId(null);
        }
    };
    useEffect(() => {
        if (!selectedListingId) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (
                event.key === "Escape" &&
                !Swal.isVisible()
            ) {
                setSelectedListingId(null);
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [selectedListingId]);
    useEffect(() => {
        if (
            selectedListingId &&
            !loading &&
            !selectedListing
        ) {
            setSelectedListingId(null);
        }
    }, [
        selectedListingId,
        selectedListing,
        loading,
    ]);
    return (
        <section>
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[0.16em] text-accent">
                            Панель адміністратора
                        </p>

                        <h1 className="mt-2 text-3xl font-black tracking-tight text-primary">
                            Оголошення
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-secondary sm:text-base">
                            Переглядайте, публікуйте,
                            скасовуйте та видаляйте
                            оголошення користувачів.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2.5">

                        {/* Кількість оголошень */}

                        <div className="rounded-xl border border-border bg-muted px-4 py-3">

                            <p className="text-center text-xs text-tertiary">
                                Завантажено
                            </p>

                            <div className="mt-1 flex items-baseline justify-center gap-1.5 tabular-nums">

                                <span className="text-xl font-semibold text-accent">
                                    {filteredListings.length}
                                </span>

                                <span className="text-sm text-tertiary">
                                    з
                                </span>

                                <span className="text-lg font-medium text-secondary">
                                    {totalListings ?? "—"}
                                </span>

                            </div>

                        </div>

                        {/* Перемикач режиму відображення */}

                        <ListingsViewSwitcher
                            value={listingsViewMode}
                            onChange={setListingsViewMode}
                        />

                    </div>
                </div>

                <AdminFilterBar

                    search={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Назва оголошення або автор..."

                    primaryFilter={{
                        id: "status",
                        label: "Статус",
                        value: statusFilter,
                        defaultValue: "all",
                        onChange: setStatusFilter,

                        options: [
                            {
                                value: "all",
                                label: "Усі статуси",
                            },
                            ...STATUS_OPTIONS,
                            {
                                value: "partner_terminated",
                                label: "Партнерство розірвано",
                            },
                            {
                                value: "partner_paused",
                                label: "Партнерство призупинено",
                            },
                        ],
                    }}

                    filters={[
                        {
                            id: "type",
                            label: "Тип",
                            value: typeFilter,
                            defaultValue: "all",
                            onChange: setTypeFilter,

                            options: [
                                {
                                    value: "all",
                                    label: "Усі типи",
                                },
                                ...LISTING_TYPES.map((type) => ({
                                    value: type,
                                    label: type,
                                })),
                            ],
                        },

                        {
                            id: "partner",
                            label: "Вид оголошення",
                            value: partnerFilter,
                            defaultValue: "all",
                            onChange: setPartnerFilter,

                            options: [
                                {
                                    value: "all",
                                    label: "Усі оголошення",
                                },
                                {
                                    value: "partner",
                                    label: "Партнерські",
                                },
                            ],
                        },

                        {
                            id: "authorization",
                            label: "Авторизація",
                            value: authorizationFilter,
                            defaultValue: "all",
                            onChange: setAuthorizationFilter,

                            options: [
                                {
                                    value: "all",
                                    label: "Усі користувачі",
                                },
                                {
                                    value: "authenticated",
                                    label: "Авторизовані",
                                },
                                {
                                    value: "guest",
                                    label: "Не авторизовані",
                                },
                            ],
                        },

                        {
                            id: "city",
                            label: "Місто",
                            value: cityFilter,
                            defaultValue: "all",
                            onChange: setCityFilter,

                            options: [
                                {
                                    value: "all",
                                    label: "Усі міста",
                                },
                                ...RAKHIV_DISTRICT_PLACES.map((place) => ({
                                    id: place.id,
                                    value: place.name,
                                    label: place.name,
                                })),
                            ],
                        },
                    ]}

                    sort={{
                        id: "sort",
                        label: "Сортування",
                        value: sortOrder,
                        defaultValue: "newest",
                        onChange: setSortOrder,

                        options: [
                            {
                                value: "newest",
                                label: "Спочатку нові",
                            },
                            {
                                value: "oldest",
                                label: "Спочатку старі",
                            },
                            {
                                value: "alphabetical-asc",
                                label: "Від А до Я",
                            },
                            {
                                value: "alphabetical-desc",
                                label: "Від Я до А",
                            },
                            {
                                value: "views-desc",
                                label: "Найбільше переглядів",
                            },
                            {
                                value: "views-asc",
                                label: "Найменше переглядів",
                            },
                        ],
                    }}

                    onReset={resetFilters}

                />


            </div>

            {loading && (
                <div className="mt-6 rounded-3xl border border-border bg-surface p-12 text-center shadow-card">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-border border-t-accent" />

                    <p className="mt-4 text-sm font-medium text-tertiary">
                        Завантаження оголошень...
                    </p>
                </div>
            )}

            {loadError && !loading && (
                <div className="mt-6 rounded-3xl border border-danger-border bg-danger-soft p-6 text-center text-sm font-semibold text-danger">
                    {loadError}
                </div>
            )}

            {/* Компактні картки оголошень */}


            {!loading &&
                !loadError &&
                filteredListings.length === 0 && (
                    <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                            <svg
                                className="h-6 w-6 text-tertiary"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <circle cx="11" cy="11" r="8" />
                                <path d="m21 21-4.3-4.3" />
                            </svg>
                        </div>

                        <h2 className="mt-4 text-lg font-bold text-primary">
                            {hasMoreListings
                                ? "Поки збігів не знайдено"
                                : "Оголошень не знайдено"}
                        </h2>

                        <p className="mt-2 text-sm text-tertiary">
                            {hasMoreListings
                                ? "Продовжіть пошук серед наступних оголошень."
                                : "Спробуйте змінити пошуковий запит або скинути фільтри."}
                        </p>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-5 rounded-lg border border-accent-border bg-accent-soft px-4 py-2 text-sm font-medium text-accent transition hover:border-accent hover:bg-accent/20"
                        >
                            Скинути фільтри
                        </button>

                    </div>
                )}
            {listingsViewMode === "cards" &&
                !loading &&
                !loadError &&
                filteredListings.length > 0 && (

                    <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:grid-cols-3">

                        {filteredListings.map((listing) => {
                            const isExpired =
                                isListingExpired(listing);

                            const statusData = getStatusData(
                                listing.status,
                                isExpired
                            );

                            const isAuthenticated =
                                Boolean(listing.author?.isAuthenticated);

                            const listingContacts =
                                getListingContacts(listing);

                            const mainContact = listingContacts[0];

                            const remainingTime =
                                getRemainingTime(listing.expiresAt);

                            return (
                                <AdminListingCard
                                    key={listing.id}
                                    listing={listing}
                                    statusData={statusData}
                                    isExpired={isExpired}
                                    isAuthenticated={isAuthenticated}
                                    mainContact={mainContact}
                                    remainingTime={remainingTime}
                                    formatDate={formatDate}
                                    navigate={navigate}
                                    onOpenDetails={setSelectedListingId}
                                >

                                    <AdminListingActions
                                        listing={listing}
                                        isExpired={isExpired}
                                        isUpdating={updatingId === listing.id}
                                        isDeleting={deletingId === listing.id}
                                        isExtending={extendingId === listing.id}
                                        shorteningId={shorteningId}

                                        STATUS_OPTIONS={STATUS_OPTIONS}
                                        EXTENSION_OPTIONS={EXTENSION_OPTIONS}
                                        SHORTEN_OPTIONS={SHORTEN_OPTIONS}

                                        handleStatusChange={handleStatusChange}
                                        handleExtendListing={handleExtendListing}
                                        handleShortenListing={handleShortenListing}
                                        handleDeleteListing={handleDeleteListing}

                                        setFacebookListing={setFacebookListing}
                                        navigate={navigate}

                                        compact={true}
                                        idPrefix="card"
                                    />

                                </AdminListingCard>
                            );
                        })}

                    </div>

                )}
            {/* Табличний режим відображення */}

            {listingsViewMode === "table" &&
                !loading &&
                !loadError &&
                filteredListings.length > 0 && (

                    <AdminListingsTable
                        listings={filteredListings}

                        getStatusData={getStatusData}
                        isListingExpired={isListingExpired}
                        getListingContacts={getListingContacts}
                        getRemainingTime={getRemainingTime}
                        formatDate={formatDate}

                        navigate={navigate}
                        onOpenDetails={setSelectedListingId}

                        renderActions={(
                            listing,
                            isExpired,
                            tableSection
                        ) => (

                            <AdminListingActions
                                listing={listing}

                                isExpired={isExpired}

                                isUpdating={
                                    updatingId === listing.id
                                }

                                isDeleting={
                                    deletingId === listing.id
                                }

                                isExtending={
                                    extendingId === listing.id
                                }

                                shorteningId={shorteningId}

                                STATUS_OPTIONS={STATUS_OPTIONS}
                                EXTENSION_OPTIONS={EXTENSION_OPTIONS}
                                SHORTEN_OPTIONS={SHORTEN_OPTIONS}

                                handleStatusChange={handleStatusChange}
                                handleExtendListing={handleExtendListing}
                                handleShortenListing={handleShortenListing}
                                handleDeleteListing={handleDeleteListing}

                                setFacebookListing={setFacebookListing}
                                navigate={navigate}

                                compact={true}
                                idPrefix="table"
                                tableSection={tableSection}
                            />

                        )}
                    />

                )}
            {/* Деталі вибраного оголошення */}

            {selectedListing && !loading && !loadError && (

                <AdminListingDetailsModal
                    key={selectedListing.id}
                    listing={selectedListing}

                    statusData={getStatusData(
                        selectedListing.status,
                        isListingExpired(selectedListing)
                    )}

                    isExpired={isListingExpired(
                        selectedListing
                    )}

                    isAuthenticated={Boolean(
                        selectedListing.author?.isAuthenticated
                    )}

                    listingContacts={getListingContacts(
                        selectedListing
                    )}

                    remainingTime={getRemainingTime(
                        selectedListing.expiresAt
                    )}

                    formatDate={formatDate}
                    navigate={navigate}

                    onClose={() =>
                        setSelectedListingId(null)
                    }
                >

                    <AdminListingActions
                        listing={selectedListing}

                        isExpired={isListingExpired(
                            selectedListing
                        )}

                        isUpdating={
                            updatingId === selectedListing.id
                        }

                        isDeleting={
                            deletingId === selectedListing.id
                        }

                        isExtending={
                            extendingId === selectedListing.id
                        }

                        shorteningId={shorteningId}

                        STATUS_OPTIONS={STATUS_OPTIONS}
                        EXTENSION_OPTIONS={EXTENSION_OPTIONS}
                        SHORTEN_OPTIONS={SHORTEN_OPTIONS}

                        handleStatusChange={handleStatusChange}
                        handleExtendListing={handleExtendListing}
                        handleShortenListing={handleShortenListing}
                        handleDeleteListing={handleDeleteListing}

                        setFacebookListing={(listing) => {
                            setSelectedListingId(null);
                            setFacebookListing(listing);
                        }}

                        navigate={navigate}

                        compact={true}
                        idPrefix="modal"
                    />

                </AdminListingDetailsModal>

            )}
            {!loading &&
                !loadError &&
                hasMoreListings && (
                    <div className="mt-8 flex justify-center">
                        <button
                            type="button"
                            onClick={loadMoreListings}
                            disabled={loadingMore}
                            className="rounded-xl bg-brand px-6 py-3 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loadingMore
                                ? "Завантаження..."
                                : "Завантажити ще"}
                        </button>
                    </div>
                )}
            {cancellationListing && (
                <ListingCancellationModal
                    key={cancellationListing.id}
                    listing={cancellationListing}
                    isSubmitting={
                        updatingId === cancellationListing.id
                    }
                    onClose={() => {
                        if (updatingId === cancellationListing.id) {
                            return;
                        }

                        setCancellationListing(null);
                    }}
                    onConfirm={async (reason) => {

                        const success = await handleStatusChange(
                            cancellationListing,
                            "cancelled",
                            reason
                        );

                        if (success) {
                            setCancellationListing(null);
                        }

                    }}
                />
            )}
            <FacebookPostModal
                isOpen={Boolean(facebookListing)}
                onClose={() => setFacebookListing(null)}
                listing={facebookListing}
            />
        </section>
    );
};



export default AdminListings;