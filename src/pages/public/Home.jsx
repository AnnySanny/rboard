import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    useNavigate,
    useParams,
} from "react-router-dom";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    startAfter,
    where,
    Timestamp,
} from "firebase/firestore";
import {
    onAuthStateChanged,
} from "firebase/auth";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import SearchFilters from "../../components/ui/SearchFilters";
import ListingsSection from "../../components/listings/cards/ListingsSection";
import AddListingButton from "../../components/listings/forms/AddListingButton";
import ListingDetailsModal from "../../components/listings/details/ListingDetailsModal";
import { mapListingDocument } from "../../utils/listings/listingMapper";
import {
    readHomeListingsCache,
    saveHomeListingsCache,
    readPartnerRosterCache,
    savePartnerRosterCache,
} from "../../utils/cache/homeListingsCache";
import ListingReels from "../../components/listings/reels/ListingReels";
import PartnerCreateListingButton from "../../components/partners/PartnerCreateListingButton";
import RealEstateDetailsModal from "../../components/partners/realEstate/details/RealEstateDetailsModal";
import ProductDetailsModal from "../../components/partners/retail/details/ProductDetailsModal";
import {
    normalizeSearchText,
} from "../../utils/listings/listingSearch";
import {
    auth,
    db,
} from "../../firebase";


const searchPhrases = [
    "Шукаю козу...",
    "Загубив телефон...",
    "Шукаю транспорт...",
    "Потрібен майстер...",
    "Шукаю квартиру...",
    "Продам велосипед...",
    "Шукаю роботу...",
    "Віддам кошенят...",
];
const categoryRoutes = {
    sale: "Продаж",
    buy: "Купівля",
    rent: "Оренда",
    services: "Послуга",
    jobs: "Робота",
    questions: "Питання",
    exchange: "Обмін",
    free: "Віддам безкоштовно",
    "lost-found": "Загублено / знайдено",
    events: "Подія",
    community: "Оголошення громади",
    other: "Інше",
};
const categorySeo = {
    sale: {
        title: "Продаж у Рахові — оголошення про продаж | RBoard",
        description:
            "Оголошення про продаж у Рахові та Рахівському районі. Товари, техніка, речі та інші пропозиції від місцевих жителів на RBoard.",
    },

    buy: {
        title: "Купівля у Рахові — оголошення про купівлю | RBoard",
        description:
            "Оголошення про купівлю в Рахові та Рахівському районі. Знайдіть актуальні пропозиції від місцевих жителів на RBoard.",
    },

    rent: {
        title: "Оренда в Рахові — житло та інші оголошення | RBoard",
        description:
            "Актуальні оголошення про оренду в Рахові та Рахівському районі. Житло, приміщення та інші пропозиції на RBoard.",
    },

    services: {
        title: "Послуги в Рахові — місцеві майстри та спеціалісти | RBoard",
        description:
            "Послуги в Рахові та Рахівському районі. Знайдіть майстрів, спеціалістів та актуальні пропозиції послуг на RBoard.",
    },

    jobs: {
        title: "Робота в Рахові — вакансії та оголошення | RBoard",
        description:
            "Робота та вакансії в Рахові й Рахівському районі. Актуальні оголошення роботодавців і пошук роботи на RBoard.",
    },

    questions: {
        title: "Питання та пошук допомоги в Рахові | RBoard",
        description:
            "Питання від жителів Рахова та Рахівського району. Пошук інформації, рекомендацій і допомоги на локальній дошці RBoard.",
    },

    exchange: {
        title: "Обмін у Рахові — оголошення | RBoard",
        description:
            "Оголошення про обмін у Рахові та Рахівському районі. Переглядайте актуальні пропозиції обміну на RBoard.",
    },

    free: {
        title: "Віддам безкоштовно в Рахові | RBoard",
        description:
            "Безкоштовні оголошення в Рахові та Рахівському районі. Речі та інші пропозиції, які місцеві жителі віддають безкоштовно.",
    },

    "lost-found": {
        title: "Загублено та знайдено в Рахові | RBoard",
        description:
            "Загублені та знайдені речі в Рахові й Рахівському районі. Переглядайте та публікуйте оголошення на RBoard.",
    },

    events: {
        title: "Події в Рахові — місцеві оголошення | RBoard",
        description:
            "Події та заходи в Рахові й Рахівському районі. Актуальні місцеві оголошення про події на RBoard.",
    },

    community: {
        title: "Оголошення громади Рахова | RBoard",
        description:
            "Оголошення громади Рахова та Рахівського району. Важлива місцева інформація та актуальні повідомлення на RBoard.",
    },

    other: {
        title: "Інші оголошення в Рахові | RBoard",
        description:
            "Інші актуальні оголошення Рахова та Рахівського району, які не належать до основних категорій RBoard.",
    },
};
const categorySlugs = Object.fromEntries(
    Object.entries(categoryRoutes).map(
        ([slug, category]) => [
            category,
            slug,
        ]
    )
);
const LISTINGS_PER_PAGE = 20;
const PARTNER_LISTINGS_PER_PAGE = 3;
const STANDARD_LISTINGS_PER_PAGE =
    LISTINGS_PER_PAGE - PARTNER_LISTINGS_PER_PAGE;

const SEARCH_BATCH_SIZE = 40;
const MAX_SEARCH_CANDIDATES = 240;
const MIN_SEARCH_LENGTH = 3;
const isListingActive = (expiresAt) => {
    if (!expiresAt) {
        return false;
    }

    const expirationDate =
        expiresAt?.toDate?.() ||
        (expiresAt instanceof Date
            ? expiresAt
            : new Date(expiresAt));

    if (
        Number.isNaN(
            expirationDate.getTime()
        )
    ) {
        return false;
    }

    return (
        expirationDate.getTime() >
        Date.now()
    );
};
const mixPartnerListings = (standardListings, partnerListings) => {
    const result = [];

    let standardIndex = 0;
    let partnerIndex = 0;

    while (standardIndex < standardListings.length) {
        for (
            let i = 0;
            i < 6 && standardIndex < standardListings.length;
            i++
        ) {
            result.push(standardListings[standardIndex++]);
        }

        if (partnerIndex < partnerListings.length) {
            result.push(partnerListings[partnerIndex++]);
        }
    }

    return result;
};
const Home = () => {
    const navigate = useNavigate();
    const {
        listingId,
        categorySlug,
    } = useParams();
    const [currentUser, setCurrentUser] =
        useState(null);
    const [canSeeFavorites, setCanSeeFavorites] =
        useState(false);
    const [partnerType, setPartnerType] = useState("");
    const [favoritesRoleLoading, setFavoritesRoleLoading] =
        useState(true);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] =
        useState("");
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
    const [isReelsOpen, setIsReelsOpen] = useState(false);
    const [searchPlaceholder, setSearchPlaceholder] =
        useState("");
    const loadingMoreRef = useRef(false);
    const requestVersionRef = useRef(0);
    const searchBufferRef = useRef([]);
    const searchCursorRef = useRef(null);
    const searchHasMoreRef = useRef(true);
    const partnerRotationRef = useRef(null);
    const partnerHasMoreRef = useRef(true);
    const cacheLoadedAtRef = useRef(0);
    useEffect(() => {
        let cancelled = false;
        let requestId = 0;

        const unsubscribe = onAuthStateChanged(
            auth,
            async (user) => {
                const currentRequest = ++requestId;

                setCurrentUser(user);
                setCanSeeFavorites(false);
                setFavoritesRoleLoading(true);
                setPartnerType("");
                // Гість
                if (!user) {
                    setFavoritesRoleLoading(false);
                    return;
                }

                try {
                    const userSnapshot = await getDoc(
                        doc(db, "users", user.uid)
                    );

                    if (
                        cancelled ||
                        currentRequest !== requestId
                    ) {
                        return;
                    }

                    const userData = userSnapshot.data();



                    const isValidUser =
                        userSnapshot.exists() &&
                        userData?.role === "user" &&
                        userData?.blocked !== true;

                    setCanSeeFavorites(isValidUser);

                    setPartnerType(
                        isValidUser &&
                            userData?.partner === true &&
                            typeof userData?.partnerType === "string"
                            ? userData.partnerType
                            : ""
                    );
                } catch (error) {
                    console.error(
                        "Помилка перевірки ролі користувача:",
                        error
                    );

                    if (
                        !cancelled &&
                        currentRequest === requestId
                    ) {
                        setCanSeeFavorites(false);
                        setPartnerType("");
                    }
                } finally {
                    if (
                        !cancelled &&
                        currentRequest === requestId
                    ) {
                        setFavoritesRoleLoading(false);
                    }
                }
            }
        );

        return () => {
            cancelled = true;
            requestId++;
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        let phraseIndex = 0;
        let charIndex = 0;
        let timeoutId;

        const typePhrase = () => {
            const currentPhrase =
                searchPhrases[phraseIndex];
            if (charIndex < currentPhrase.length) {
                charIndex++;

                setSearchPlaceholder(
                    currentPhrase.slice(0, charIndex)
                );

                timeoutId = setTimeout(
                    typePhrase,
                    100
                );

                return;
            }
            timeoutId = setTimeout(() => {
                setSearchPlaceholder("");

                phraseIndex =
                    (phraseIndex + 1) %
                    searchPhrases.length;

                charIndex = 0;
                timeoutId = setTimeout(
                    typePhrase,
                    300
                );
            }, 2000);
        };
        typePhrase();

        return () => {
            clearTimeout(timeoutId);
        };
    }, []);

    const [activeCategory, setActiveCategory] =
        useState(
            () => categoryRoutes[categorySlug] || "Усі"
        );


    useEffect(() => {
        if (!categorySlug) {
            return;
        }

        const category =
            categoryRoutes[categorySlug];

        if (category) {
            setActiveCategory(category);
        }
    }, [categorySlug]);


    const handleCategoryChange = (category) => {
        setActiveCategory(category);

        if (category === "Усі") {
            navigate("/");
            return;
        }
        if (category === "Обрані") {
            navigate("/");
            return;
        }

        const slug =
            categorySlugs[category];

        if (slug) {
            navigate(`/category/${slug}`);
        }
    };

    const [sortOrder, setSortOrder] =
        useState("newest");

    const [viewMode, setViewMode] =
        useState("grid");

    const [listings, setListings] =
        useState([]);
    const [directListing, setDirectListing] =
        useState(null);
    const [loading, setLoading] =
        useState(true);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [loadError, setLoadError] =
        useState("");

    const [lastDocument, setLastDocument] =
        useState(null);

    const [hasMoreListings, setHasMoreListings] =
        useState(true);

    const [showScrollTop, setShowScrollTop] =
        useState(false);
    useEffect(() => {
        const handleScroll = () => {
            setShowScrollTop(
                window.scrollY > 600
            );
        };

        window.addEventListener(
            "scroll",
            handleScroll
        );

        handleScroll();

        return () => {
            window.removeEventListener(
                "scroll",
                handleScroll
            );
        };
    }, []);
    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };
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


    const getPartnerUids = async (version) => {
        const cache = readPartnerRosterCache();

        if (cache !== null) {
            return cache;
        }

        const snapshot = await getDocs(
            query(
                collection(db, "publicProfiles"),
                where("partner", "==", true)
            )
        );

        if (version !== requestVersionRef.current) {
            return null;
        }

        const uids = snapshot.docs.map(
            (document) => document.id
        );

        savePartnerRosterCache(uids);

        return uids;
    };
    const fetchPartnerListings = async (
        count,
        version,
        previousRotation
    ) => {
        let rotation = previousRotation;

        if (!rotation) {
            const uids = await getPartnerUids(version);

            if (
                !uids ||
                version !== requestVersionRef.current
            ) {
                return null;
            }

            rotation = {
                uids,

                nextIndex: uids.length > 0
                    ? Math.floor(Math.random() * uids.length)
                    : 0,

                cursors: new Map(),
                exhausted: new Set(),
            };
        }

        const uids = rotation.uids;

        let nextIndex = rotation.nextIndex;

        const cursors = new Map(rotation.cursors);

        const exhausted = new Set(rotation.exhausted);

        const receivedListings = [];

        while (
            receivedListings.length < count &&
            exhausted.size < uids.length
        ) {
            if (version !== requestVersionRef.current) {
                return null;
            }

            const partnerUid = uids[nextIndex];

            nextIndex =
                (nextIndex + 1) % uids.length;

            if (exhausted.has(partnerUid)) {
                continue;
            }

            const cursor =
                cursors.get(partnerUid) || null;

            const snapshot = await getDocs(
                buildListingsQuery(
                    cursor,
                    1,
                    "partner",
                    partnerUid
                )
            );

            if (version !== requestVersionRef.current) {
                return null;
            }

            if (snapshot.empty) {
                exhausted.add(partnerUid);
                continue;
            }

            const listingDocument = snapshot.docs[0];

            cursors.set(
                partnerUid,
                listingDocument
            );

            receivedListings.push(
                mapListingDocument(listingDocument)
            );
        }

        return {
            listings: receivedListings,

            hasMore: exhausted.size < uids.length,

            rotation: {
                uids,
                nextIndex,
                cursors,
                exhausted,
            },
        };
    };

    const fetchListingsPage = async (
        cursor = null,
        version
    ) => {
        // Для "Обраних" залишаємо звичайну пагінацію
        // без обмеження партнерських оголошень.
        if (activeCategory === "Обрані") {
            if (!currentUser?.uid) {
                return {
                    listings: [],
                    lastDocument: null,
                    hasMore: false,
                };
            }

            const snapshot = await getDocs(
                buildListingsQuery(
                    cursor,
                    LISTINGS_PER_PAGE + 1
                )
            );

            if (version !== requestVersionRef.current) {
                return null;
            }

            const documents = snapshot.docs.slice(
                0,
                LISTINGS_PER_PAGE
            );

            return {
                listings: documents.map(mapListingDocument),
                lastDocument:
                    documents[documents.length - 1] || cursor,
                hasMore:
                    snapshot.docs.length > LISTINGS_PER_PAGE,
            };
        }

        // Читаємо лише потрібний вид оголошень.
        // Один додатковий документ використовується,
        // щоб точно визначити наявність наступної сторінки.
        const readKind = async (kind, count, currentCursor) => {
            const snapshot = await getDocs(
                buildListingsQuery(
                    currentCursor,
                    count + 1,
                    kind
                )
            );

            if (version !== requestVersionRef.current) {
                return null;
            }

            const documents = snapshot.docs.slice(0, count);

            return {
                listings: documents.map(mapListingDocument),
                lastDocument:
                    documents[documents.length - 1] ||
                    currentCursor,
                hasMore: snapshot.docs.length > count,
            };
        };

        // Якщо партнерські закінчилися, одразу
        // запитуємо 20 звичайних замість 17.
        const standardLimit = partnerHasMoreRef.current
            ? STANDARD_LISTINGS_PER_PAGE
            : LISTINGS_PER_PAGE;

        const standardResult = await readKind(
            "standard",
            standardLimit,
            cursor
        );

        if (!standardResult) return null;

        const standardListings = [...standardResult.listings];

        let nextStandardCursor = standardResult.lastDocument;
        let hasMoreStandard = standardResult.hasMore;

        let nextPartnerRotation = partnerRotationRef.current;
        let hasMorePartners = partnerHasMoreRef.current;

        let partnerListings = [];

        // Не перевищуємо 15%, навіть якщо
        // звичайних оголошень залишилося мало.
        const partnerLimit = Math.min(
            PARTNER_LISTINGS_PER_PAGE,
            Math.floor(
                standardListings.length *
                PARTNER_LISTINGS_PER_PAGE /
                STANDARD_LISTINGS_PER_PAGE
            )
        );

        if (partnerLimit > 0 && hasMorePartners) {
            const partnerResult = await fetchPartnerListings(
                partnerLimit,
                version,
                nextPartnerRotation
            );

            if (!partnerResult) return null;

            partnerListings = partnerResult.listings;

            nextPartnerRotation = partnerResult.rotation;

            hasMorePartners = partnerResult.hasMore;
        }

        // Якщо партнерських менше трьох,
        // заповнюємо вільні позиції звичайними.
        const remainingSlots =
            LISTINGS_PER_PAGE -
            standardListings.length -
            partnerListings.length;

        if (remainingSlots > 0 && hasMoreStandard) {
            const extraResult = await readKind(
                "standard",
                remainingSlots,
                nextStandardCursor
            );

            if (!extraResult) return null;

            standardListings.push(...extraResult.listings);
            nextStandardCursor = extraResult.lastDocument;
            hasMoreStandard = extraResult.hasMore;
        }
        return {
            listings: mixPartnerListings(
                standardListings,
                partnerListings
            ),
            lastDocument: nextStandardCursor,
            hasMore: hasMoreStandard,
            partnerRotation: nextPartnerRotation,
            partnerHasMore: hasMorePartners,
        };
    };

    const buildListingsQuery = (
        lastVisibleDocument = null,
        pageLimit = LISTINGS_PER_PAGE,
        listingKind = null,
        partnerUid = null
    ) => {
        const constraints = [
            where(
                "status",
                "==",
                "approved"
            ),
            where(
                "expiresAt",
                ">",
                Timestamp.now()
            ),
        ];
        if (listingKind) {
            constraints.push(
                where(
                    "listingKind",
                    "==",
                    listingKind
                )
            );
        }
        if (partnerUid) {
            constraints.push(
                where(
                    "partnerUid",
                    "==",
                    partnerUid
                )
            );
        }
        if (
            activeCategory !== "Усі" &&
            activeCategory !== "Обрані"
        ) {
            constraints.push(
                where(
                    "type",
                    "==",
                    activeCategory
                )
            );
        }

        if (
            activeCategory === "Обрані" &&
            currentUser?.uid
        ) {
            constraints.push(
                where(
                    "favoriteUserIds",
                    "array-contains",
                    currentUser.uid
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
            limit(pageLimit)
        );

        return query(
            collection(db, "listings"),
            ...constraints
        );
    };

    const buildSearchQuery = (
        lastVisibleDocument = null
    ) => {
        const normalizedSearch =
            normalizeSearchText(debouncedSearch);

        const words = normalizedSearch
            .split(" ")
            .filter(Boolean);

        const anchor = [...words].sort(
            (a, b) => b.length - a.length
        )[0];

        const constraints = [
            where("status", "==", "approved"),
        ];

        if (activeCategory === "Обрані") {
            if (!currentUser?.uid) {
                return null;
            }

            constraints.push(
                where(
                    "favoriteUserIds",
                    "array-contains",
                    currentUser.uid
                )
            );
        } else {
            constraints.push(
                where(
                    "searchTokens",
                    "array-contains",
                    anchor
                )
            );

            if (activeCategory !== "Усі") {
                constraints.push(
                    where(
                        "type",
                        "==",
                        activeCategory
                    )
                );
            }
        }
        const sortConfig = getSortConfig();

        constraints.push(
            orderBy(
                sortConfig.field,
                sortConfig.direction
            )
        );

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

        if (
            data.status !== "approved" ||
            !isListingActive(data.expiresAt)
        ) {
            return false;
        }

        const words = normalizeSearchText(
            debouncedSearch
        )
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

                const snapshot = await getDocs(
                    searchQuery
                );

                if (version !== requestVersionRef.current) {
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
                const document = buffer.shift();

                checkedCandidates++;

                if (matchesSearch(document)) {
                    found.push(
                        mapListingDocument(document)
                    );
                }
            }
        }

        if (version !== requestVersionRef.current) {
            return null;
        }

        searchCursorRef.current = cursor;
        searchBufferRef.current = buffer;
        searchHasMoreRef.current = hasMore;

        return {
            listings: found,
            hasMore: buffer.length > 0 || hasMore,
        };
    };
    const normalizedSearch =
        normalizeSearchText(debouncedSearch);

    const effectiveSearch =
        normalizedSearch.length >= MIN_SEARCH_LENGTH
            ? normalizedSearch
            : "";

    const listingsCacheKey =
        activeCategory === "Обрані"
            ? null
            : JSON.stringify([
                activeCategory,
                sortOrder,
                effectiveSearch,
            ]);

    const saveCurrentListingsCache = (
        nextListings,
        nextLastDocument,
        nextHasMore
    ) => {
        if (!listingsCacheKey) return;

        saveHomeListingsCache(listingsCacheKey, {
            listings: nextListings,

            lastDocument: nextLastDocument,

            hasMoreListings: nextHasMore,

            partnerRotation: partnerRotationRef.current,

            partnerHasMore: partnerHasMoreRef.current,

            searchBuffer: [...searchBufferRef.current],

            searchCursor: searchCursorRef.current,

            searchHasMore: searchHasMoreRef.current,

            isSearching: Boolean(effectiveSearch),

            loadedAt: cacheLoadedAtRef.current,
        });
    };

    const loadListings = async (version) => {
        setLoading(true);
        setLoadError("");

        setListings([]);
        setLastDocument(null);
        setHasMoreListings(false);

        const normalizedSearch =
            normalizeSearchText(debouncedSearch);

        const isSearching =
            normalizedSearch.length >= MIN_SEARCH_LENGTH;

        // Перевіряємо наявність актуального кешу

        const cache = readHomeListingsCache(
            listingsCacheKey
        );

        if (cache) {
            setListings(cache.listings);

            setLastDocument(cache.lastDocument);

            setHasMoreListings(cache.hasMoreListings);

            partnerRotationRef.current =
                cache.partnerRotation;

            partnerHasMoreRef.current =
                cache.partnerHasMore;

            searchBufferRef.current =
                [...cache.searchBuffer];

            searchCursorRef.current =
                cache.searchCursor;

            searchHasMoreRef.current =
                cache.searchHasMore;

            cacheLoadedAtRef.current =
                cache.loadedAt;

            setLoading(false);

            return;
        }

        // Якщо кешу немає — завантажуємо з Firestore

        cacheLoadedAtRef.current = Date.now();

        try {
            if (isSearching) {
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

                saveCurrentListingsCache(
                    result.listings,
                    null,
                    result.hasMore
                );

            } else {
                const result = await fetchListingsPage(
                    null,
                    version
                );

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                setListings(result.listings);
                setLastDocument(result.lastDocument);
                setHasMoreListings(result.hasMore);

                if (activeCategory !== "Обрані") {
                    partnerRotationRef.current =
                        result.partnerRotation;

                    partnerHasMoreRef.current =
                        result.partnerHasMore;
                }

                saveCurrentListingsCache(
                    result.listings,
                    result.lastDocument,
                    result.hasMore
                );
            }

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

        const normalizedSearch =
            normalizeSearchText(debouncedSearch);

        const isSearching =
            normalizedSearch.length >= MIN_SEARCH_LENGTH;

        if (!isSearching && !lastDocument) {
            return;
        }

        const version = requestVersionRef.current;

        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadError("");

        try {
            if (isSearching) {
                const result =
                    await fetchSearchPage(version);

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                const nextListings = [
                    ...listings,
                    ...result.listings,
                ];

                setListings(nextListings);

                setHasMoreListings(result.hasMore);

                saveCurrentListingsCache(
                    nextListings,
                    null,
                    result.hasMore
                );
            } else {
                const result = await fetchListingsPage(
                    lastDocument,
                    version
                );

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                const existingIds = new Set(
                    listings.map((item) => item.id)
                );

                const nextListings = [
                    ...listings,
                    ...result.listings.filter(
                        (item) => !existingIds.has(item.id)
                    ),
                ];

                setListings(nextListings);

                setLastDocument(result.lastDocument);
                setHasMoreListings(result.hasMore);
                if (activeCategory !== "Обрані") {
                    partnerRotationRef.current =
                        result.partnerRotation;

                    partnerHasMoreRef.current =
                        result.partnerHasMore;
                }
                saveCurrentListingsCache(
                    nextListings,
                    result.lastDocument,
                    result.hasMore
                );
            }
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

    const listingsUserId =
        activeCategory === "Обрані" ? currentUser?.uid : null;


    useEffect(() => {
        requestVersionRef.current += 1;

        const version = requestVersionRef.current;

        searchBufferRef.current = [];
        searchCursorRef.current = null;
        searchHasMoreRef.current = true;

        partnerRotationRef.current = null;
        partnerHasMoreRef.current = true;

        loadingMoreRef.current = false;
        setLoadingMore(false);

        loadListings(version);

        return () => {
            requestVersionRef.current += 1;
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        activeCategory,
        sortOrder,
        listingsUserId,
        effectiveSearch,
    ]);

    useEffect(() => {
        if (!listingId) {
            setDirectListing(null);
            return;
        }

        const existingListing = listings.find(
            (item) => item.id === listingId
        );

        if (
            existingListing ||
            directListing?.id === listingId
        ) {
            return;
        }

        let active = true;

        const loadDirectListing = async () => {
            try {
                const listingRef = doc(
                    db,
                    "listings",
                    listingId
                );

                const snapshot = await getDoc(listingRef);

                if (!active) return;

                if (!snapshot.exists()) {
                    setDirectListing(null);
                    return;
                }

                const data = snapshot.data();

                if (
                    data.status !== "approved" ||
                    !isListingActive(data.expiresAt)
                ) {
                    setDirectListing(null);
                    return;
                }

                setDirectListing(
                    mapListingDocument(snapshot)
                );
            } catch (error) {
                if (active) {
                    console.error(
                        "Помилка завантаження оголошення:",
                        error
                    );
                }
            }
        };

        loadDirectListing();

        return () => {
            active = false;
        };
    }, [listingId, listings, directListing]);



    const selectedListing = useMemo(() => {
        if (!listingId) return null;

        const existingListing = listings.find(
            (item) => item.id === listingId
        );

        if (existingListing) {
            return existingListing;
        }

        if (directListing?.id === listingId) {
            return directListing;
        }

        return null;
    }, [listings, listingId, directListing]);


    useEffect(() => {
        const defaultTitle =
            "RBoard — оголошення Рахів | Купівля, продаж, робота та послуги";

        const defaultDescription =
            "RBoard — локальна дошка оголошень Рахова. Купівля та продаж товарів, робота, оренда, послуги, події та оголошення громади.";

        const descriptionMeta = document.querySelector(
            'meta[name="description"]'
        );

        const canonicalLink = document.querySelector(
            'link[rel="canonical"]'
        );

        const ogTitle = document.querySelector(
            'meta[property="og:title"]'
        );

        const ogDescription = document.querySelector(
            'meta[property="og:description"]'
        );

        const ogUrl = document.querySelector(
            'meta[property="og:url"]'
        );

        if (selectedListing) {
            const location =
                selectedListing.city ||
                selectedListing.location ||
                "Рахів";

            const listingTitle =
                `${selectedListing.title} — ${location} | RBoard`;

            const rawDescription =
                selectedListing.description?.trim() ||
                `${selectedListing.category || "Оголошення"} у ${location}. Переглянути детальну інформацію на RBoard.`;

            const listingDescription =
                rawDescription.length > 160
                    ? `${rawDescription.slice(0, 157)}...`
                    : rawDescription;

            const listingUrl =
                `https://rboard.netlify.app/listing/${selectedListing.id}`;

            document.title = listingTitle;

            descriptionMeta?.setAttribute(
                "content",
                listingDescription
            );

            canonicalLink?.setAttribute(
                "href",
                listingUrl
            );

            ogTitle?.setAttribute(
                "content",
                listingTitle
            );

            ogDescription?.setAttribute(
                "content",
                listingDescription
            );

            ogUrl?.setAttribute(
                "content",
                listingUrl
            );

            return;
        }
        const currentCategorySeo =
            categorySlug
                ? categorySeo[categorySlug]
                : null;

        if (currentCategorySeo) {
            const categoryUrl =
                `https://rboard.netlify.app/category/${categorySlug}`;

            document.title =
                currentCategorySeo.title;

            descriptionMeta?.setAttribute(
                "content",
                currentCategorySeo.description
            );

            canonicalLink?.setAttribute(
                "href",
                categoryUrl
            );

            ogTitle?.setAttribute(
                "content",
                currentCategorySeo.title
            );

            ogDescription?.setAttribute(
                "content",
                currentCategorySeo.description
            );

            ogUrl?.setAttribute(
                "content",
                categoryUrl
            );

            return;
        }
        document.title = defaultTitle;

        descriptionMeta?.setAttribute(
            "content",
            defaultDescription
        );

        canonicalLink?.setAttribute(
            "href",
            "https://rboard.netlify.app/"
        );

        ogTitle?.setAttribute(
            "content",
            "RBoard — оголошення Рахів"
        );

        ogDescription?.setAttribute(
            "content",
            "Локальна дошка оголошень Рахова. Купуйте, продавайте, знаходьте роботу, житло та послуги поруч."
        );

        ogUrl?.setAttribute(
            "content",
            "https://rboard.netlify.app/"
        );
    }, [selectedListing, categorySlug]);

    useEffect(() => {
        const scriptId = "listing-structured-data";

        const oldScript =
            document.getElementById(scriptId);

        if (oldScript) {
            oldScript.remove();
        }

        if (!selectedListing) {
            return;
        }

        const listingUrl =
            `https://rboard.netlify.app/listing/${selectedListing.id}`;

        const location =
            selectedListing.city ||
            selectedListing.location ||
            "Рахів";

        const description =
            selectedListing.description ||
            `${selectedListing.category || "Оголошення"} у ${location}`;

        const structuredData = {
            "@context": "https://schema.org",
            "@type": "WebPage",

            "@id": listingUrl,
            url: listingUrl,

            name: selectedListing.title,
            description,

            inLanguage: "uk",

            mainEntity: {
                "@type": "CreativeWork",

                name: selectedListing.title,
                description,

                url: listingUrl,

                ...(selectedListing.images?.length > 0 && {
                    image: selectedListing.images,
                }),

                ...(selectedListing.createdAt instanceof Date && {
                    datePublished:
                        selectedListing.createdAt.toISOString(),
                }),

                contentLocation: {
                    "@type": "Place",

                    name: location,

                    address: {
                        "@type": "PostalAddress",

                        addressLocality:
                            selectedListing.city ||
                            location,

                        ...(selectedListing.region && {
                            addressRegion:
                                selectedListing.region,
                        }),

                        addressCountry: "UA",
                    },
                },
            },
        };

        const script =
            document.createElement("script");

        script.id = scriptId;
        script.type = "application/ld+json";

        script.textContent =
            JSON.stringify(structuredData);

        document.head.appendChild(script);

        return () => {
            const currentScript =
                document.getElementById(scriptId);

            if (currentScript) {
                currentScript.remove();
            }
        };
    }, [selectedListing]);

    const openListing = (listing) => {
        navigate(`/listing/${listing.id}`, {
            state: {
                fromHome: true,
            },
        });
    };
    const openRelatedListing = (listing) => {
        if (!listing?.id) return;


        setDirectListing(listing);

        navigate(`/listing/${listing.id}`, {
            state: {
                fromHome: true,
            },
        });
    };
    const closeListing = () => {
        navigate("/");
    };

    const isRegularListing = (item) =>
        item.listingKind !== "partner";
    const photoItemListing =
        listings.find((item) =>
            isRegularListing(item) &&
            Array.isArray(item.images) &&
            item.images.filter((image) => image?.imageUrl).length >= 2
        ) ||
        listings.find(isRegularListing);
    return (
        <div className="flex min-h-screen flex-col bg-slate-100">
            <Navbar />

            <main className="flex-1">
                <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
                    <h1 className="sr-only">
                        Оголошення Рахів — локальна дошка оголошень RBoard
                    </h1>
                    <div
                        className={`grid gap-3 ${partnerType ? "sm:grid-cols-2" : "grid-cols-1"
                            }`}
                    >
                        <div className="min-w-0">
                            <AddListingButton />
                        </div>

                        {partnerType && (
                            <div className="min-w-0">
                                <PartnerCreateListingButton
                                    partnerType={partnerType}
                                    onCreate={(type) => {
                                        if (type === "real_estate") {
                                            navigate("/user/partner/create/real-estate");
                                        } else if (type === "retail") {
                                            navigate("/user/partner/create/retail");
                                        }
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    <SearchFilters
                        search={search}
                        setSearch={setSearch}
                        searchPlaceholder={searchPlaceholder}
                        activeCategory={activeCategory}
                        setActiveCategory={handleCategoryChange}
                        sortOrder={sortOrder}
                        setSortOrder={setSortOrder}
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        canSeeFavorites={canSeeFavorites}
                        favoritesRoleLoading={favoritesRoleLoading}
                        onOpenReels={() => {
                            if (!loading && !loadError && listings.length > 0) {
                                setIsReelsOpen(true);
                            }
                        }}
                    />

                    {loading && (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="relative">
                                <div className="h-11 w-11 rounded-full border-4 border-blue-100" />

                                <div className="absolute inset-0 h-11 w-11 animate-spin rounded-full border-4 border-transparent border-t-blue-600" />
                            </div>

                            <p className="mt-5 text-sm font-semibold text-slate-700">
                                Завантаження оголошень
                                <span className="animate-pulse">
                                    ...
                                </span>
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                                Зачекайте кілька секунд
                            </p>
                        </div>
                    )}

                    {loadError && (
                        <div className="my-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-sm font-medium text-red-700">
                            {loadError}
                        </div>
                    )}

                    {!loading && !loadError && (
                        <>
                            <ListingsSection
                                listings={listings}
                                viewMode={viewMode}
                                onListingClick={openListing}
                                canSeeFavorites={canSeeFavorites}
                                showFavoriteItem={activeCategory === "Обрані" && canSeeFavorites}
                                showEndItem={activeCategory === "Усі" && !search.trim() && !debouncedSearch.trim()}
                                hasMoreListings={hasMoreListings || loadingMore}
                            />

                            {hasMoreListings && !loading && (
                                <div className="mt-10 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={loadMoreListings}
                                        disabled={loadingMore || loading}
                                        className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {loadingMore
                                            ? "Завантаження..."
                                            : "Завантажити ще"}
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                </div>
            </main>
            {selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "real_estate" ? (

                <RealEstateDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                />

            ) : selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "retail" ? (

                <ProductDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                />

            ) : (

                <ListingDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                    showPhotoItem={
                        activeCategory === "Усі" &&
                        !search.trim() &&
                        !debouncedSearch.trim() &&
                        Boolean(
                            selectedListing &&
                            selectedListing.id === photoItemListing?.id
                        )
                    }
                />

            )}
            {isReelsOpen && (
                <ListingReels
                    listings={listings.filter(
                        (item) => item.listingKind !== "partner"
                    )}
                    onClose={() => setIsReelsOpen(false)}
                    onLoadMore={loadMoreListings}
                    hasMoreListings={hasMoreListings}
                    loadingMore={loadingMore}
                />
            )}
            <Footer />
            {showScrollTop && (
                <button
                    type="button"
                    onClick={scrollToTop}
                    aria-label="Повернутися наверх"
                    title="Наверх"
                    className="fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition duration-200 hover:-translate-y-1 hover:bg-blue-700 hover:shadow-xl sm:bottom-7 sm:right-7 sm:h-14 sm:w-14"
                >
                    <svg
                        className="h-6 w-6"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="m18 15-6-6-6 6" />
                    </svg>
                </button>
            )}
        </div>
    );
};

export default Home;