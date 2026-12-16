import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { getDocs } from "firebase/firestore";

import {
    normalizeSearchText,
} from "../utils/listings/listingSearch";

import {
    mapListingDocument,
} from "../utils/listings/listingMapper";

import {
    readHomeListingsCache,
    saveHomeListingsCache,
} from "../utils/cache/homeListingsCache";

import {
    buildHomeListingsQuery,
} from "../utils/listings/homeListingsQuery";

import {
    createPartnerListingsService,
} from "../utils/listings/partnerListingsService";

import {
    createListingSearchService,
} from "../utils/listings/listingSearchService";


// НАЛАШТУВАННЯ

const LISTINGS_PER_PAGE = 20;

const PARTNER_LISTINGS_PER_PAGE = 3;

const STANDARD_LISTINGS_PER_PAGE =
    LISTINGS_PER_PAGE - PARTNER_LISTINGS_PER_PAGE;

const MIN_SEARCH_LENGTH = 3;


// ОБ'ЄДНАННЯ ЗВИЧАЙНИХ ТА ПАРТНЕРСЬКИХ ОГОЛОШЕНЬ

const mixPartnerListings = (
    standardListings,
    partnerListings
) => {
    const result = [];

    let standardIndex = 0;
    let partnerIndex = 0;

    while (standardIndex < standardListings.length) {
        for (
            let i = 0;
            i < 6 && standardIndex < standardListings.length;
            i++
        ) {
            result.push(
                standardListings[standardIndex++]
            );
        }

        if (partnerIndex < partnerListings.length) {
            result.push(
                partnerListings[partnerIndex++]
            );
        }
    }

    return result;
};


// ОБ'ЄДНАННЯ БЕЗ ДУБЛІКАТІВ

const mergeUniqueListings = (
    currentListings,
    newListings
) => {
    const existingIds = new Set(
        currentListings.map((item) => item.id)
    );

    return [
        ...currentListings,
        ...newListings.filter((item) => {
            if (existingIds.has(item.id)) return false;

            existingIds.add(item.id);

            return true;
        }),
    ];
};


// ОСНОВНИЙ ХУК

const useHomeListings = ({
    feedEnabled,
    activeCategory,
    sortOrder,
    currentUser,
    debouncedSearch,
    isListingActive,
}) => {

    // СТАН ЗАВАНТАЖЕННЯ

    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [lastDocument, setLastDocument] =
        useState(null);

    const [hasMoreListings, setHasMoreListings] =
        useState(true);


    // КУРСОРИ ТА БУФЕРИ

    const loadingMoreRef = useRef(false);
    const requestVersionRef = useRef(0);

    const searchBufferRef = useRef([]);
    const searchCursorRef = useRef(null);
    const searchHasMoreRef = useRef(true);

    const partnerRotationRef = useRef(null);
    const partnerHasMoreRef = useRef(true);

    const standardBufferRef = useRef([]);

    const cacheLoadedAtRef = useRef(0);


    // ПІДГОТОВКА ПОШУКУ

    const normalizedSearch = useMemo(
        () => normalizeSearchText(debouncedSearch),
        [debouncedSearch]
    );

    const searchWords = useMemo(
        () => normalizedSearch.split(" ").filter(Boolean),
        [normalizedSearch]
    );

    const searchAnchor = useMemo(
        () => [...searchWords].sort(
            (a, b) => b.length - a.length
        )[0],
        [searchWords]
    );

    const isSearching =
        normalizedSearch.length >= MIN_SEARCH_LENGTH;

    const effectiveSearch =
        isSearching ? normalizedSearch : "";


    // ФОРМУВАННЯ ЗАПИТІВ

    const buildListingsQuery = (
        lastVisibleDocument = null,
        pageLimit = LISTINGS_PER_PAGE,
        listingKind = null,
        partnerUid = null
    ) => {
        return buildHomeListingsQuery(
            {
                activeCategory,
                sortOrder,
                uid: currentUser?.uid,
                listingKind,
                partnerUid,
            },
            lastVisibleDocument,
            pageLimit
        );
    };


    // ПАРТНЕРСЬКА РОТАЦІЯ

    const {
        getPartnerUids,
        fetchPartnerListings,
    } = createPartnerListingsService({
        requestVersionRef,
        buildListingsQuery,
        maxBatchSize: PARTNER_LISTINGS_PER_PAGE,
    });


    // ПОШУКОВИЙ СЕРВІС

    const {
        fetchSearchPage,
    } = createListingSearchService({
        activeCategory,
        sortOrder,
        uid: currentUser?.uid,
        searchAnchor,
        searchWords,
        isListingActive,
        requestVersionRef,
        searchBufferRef,
        searchCursorRef,
        searchHasMoreRef,
        pageSize: LISTINGS_PER_PAGE,
    });


    // ЗАВАНТАЖЕННЯ СТОРІНКИ ОГОЛОШЕНЬ

    const fetchListingsPage = async (
        cursor = null,
        version
    ) => {

        // Обране або ручне сортування без партнерської ротації
        if (
            activeCategory === "Обрані" ||
            sortOrder !== "default"
        ) {
            if (
                activeCategory === "Обрані" &&
                !currentUser?.uid
            ) {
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

            if (
                version !== requestVersionRef.current
            ) {
                return null;
            }

            const documents = snapshot.docs.slice(
                0,
                LISTINGS_PER_PAGE
            );

            return {
                listings:
                    documents.map(mapListingDocument),

                lastDocument:
                    documents[documents.length - 1] ||
                    cursor,

                hasMore:
                    snapshot.docs.length >
                    LISTINGS_PER_PAGE,

                standardBuffer: [],

                partnerRotation: null,

                partnerHasMore: false,
            };
        }


        // Використовуємо наявний буфер
        const standardBuffer =
            standardBufferRef.current.filter(
                (document) =>
                    isListingActive(
                        document.data().expiresAt
                    )
            );

        const standardFetchLimit =
            LISTINGS_PER_PAGE + 1 -
            standardBuffer.length;


        // Заздалегідь отримуємо список партнерів
        const rosterRequest =
            partnerHasMoreRef.current &&
                !partnerRotationRef.current
                ? getPartnerUids(version).then(
                    (uids) => ({
                        ok: true,
                        uids,
                    }),
                    (error) => ({
                        ok: false,
                        error,
                    })
                )
                : null;


        // Отримуємо звичайні оголошення
        const snapshot = await getDocs(
            buildListingsQuery(
                cursor,
                standardFetchLimit,
                "standard"
            )
        );

        if (
            version !== requestVersionRef.current
        ) {
            return null;
        }

        const standardDocuments = [
            ...standardBuffer,
            ...snapshot.docs,
        ];

        const nextStandardCursor =
            snapshot.docs[snapshot.docs.length - 1] ||
            cursor;

        let nextPartnerRotation =
            partnerRotationRef.current;

        let hasMorePartners =
            partnerHasMoreRef.current;

        let partnerListings = [];


        // Максимальна частка партнерських оголошень
        const availableStandardCount = Math.min(
            STANDARD_LISTINGS_PER_PAGE,
            standardDocuments.length
        );

        const partnerLimit = Math.min(
            PARTNER_LISTINGS_PER_PAGE,
            Math.floor(
                availableStandardCount *
                PARTNER_LISTINGS_PER_PAGE /
                STANDARD_LISTINGS_PER_PAGE
            )
        );


        // Завантаження партнерських оголошень
        if (partnerLimit > 0 && hasMorePartners) {
            const partnerResult =
                await fetchPartnerListings(
                    partnerLimit,
                    version,
                    nextPartnerRotation,
                    rosterRequest
                );

            if (!partnerResult) return null;

            partnerListings =
                partnerResult.listings;

            nextPartnerRotation =
                partnerResult.rotation;

            hasMorePartners =
                partnerResult.hasMore;
        }


        // Формування сторінки
        const standardCount =
            LISTINGS_PER_PAGE -
            partnerListings.length;

        const standardListings =
            standardDocuments
                .slice(0, standardCount)
                .map(mapListingDocument);

        const nextStandardBuffer =
            standardDocuments.slice(
                standardCount
            );

        return {
            listings: mixPartnerListings(
                standardListings,
                partnerListings
            ),

            lastDocument: nextStandardCursor,

            hasMore:
                nextStandardBuffer.length > 0,

            standardBuffer: nextStandardBuffer,

            partnerRotation:
                nextPartnerRotation,

            partnerHasMore:
                hasMorePartners,
        };
    };


    // КЛЮЧ КЕШУ

    const listingsCacheKey =
        activeCategory === "Обрані"
            ? null
            : JSON.stringify([
                activeCategory,
                sortOrder,
                effectiveSearch,
            ]);


    // ЗБЕРЕЖЕННЯ КЕШУ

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

            partnerRotation:
                partnerRotationRef.current,

            partnerHasMore:
                partnerHasMoreRef.current,

            standardBuffer: [
                ...standardBufferRef.current
            ],

            searchBuffer: [
                ...searchBufferRef.current
            ],

            searchCursor:
                searchCursorRef.current,

            searchHasMore:
                searchHasMoreRef.current,

            isSearching:
                Boolean(effectiveSearch),

            loadedAt:
                cacheLoadedAtRef.current,
        });
    };


    // ПОЧАТКОВЕ ЗАВАНТАЖЕННЯ

    const loadListings = async (version) => {
        setLoading(true);
        setLoadError("");

        setListings([]);
        setLastDocument(null);
        setHasMoreListings(false);


        // Перевірка кешу
        const cache =
            readHomeListingsCache(
                listingsCacheKey
            );

        if (cache) {
            setListings(cache.listings);

            setLastDocument(cache.lastDocument);

            setHasMoreListings(
                cache.hasMoreListings
            );

            partnerRotationRef.current =
                cache.partnerRotation;

            partnerHasMoreRef.current =
                cache.partnerHasMore;

            standardBufferRef.current = [
                ...(cache.standardBuffer || [])
            ];

            searchBufferRef.current = [
                ...cache.searchBuffer
            ];

            searchCursorRef.current =
                cache.searchCursor;

            searchHasMoreRef.current =
                cache.searchHasMore;

            cacheLoadedAtRef.current =
                cache.loadedAt;

            setLoading(false);

            return;
        }


        // Завантаження з Firestore
        cacheLoadedAtRef.current = Date.now();

        try {

            // Пошук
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

                setHasMoreListings(
                    result.hasMore
                );

                saveCurrentListingsCache(
                    result.listings,
                    null,
                    result.hasMore
                );

            } else {

                // Звичайна стрічка
                const result =
                    await fetchListingsPage(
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

                setLastDocument(
                    result.lastDocument
                );

                setHasMoreListings(
                    result.hasMore
                );

                if (activeCategory !== "Обрані") {
                    partnerRotationRef.current =
                        result.partnerRotation;

                    partnerHasMoreRef.current =
                        result.partnerHasMore;

                    standardBufferRef.current =
                        result.standardBuffer;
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


    // ЗАВАНТАЖЕННЯ НАСТУПНОЇ СТОРІНКИ

    const loadMoreListings = async () => {
        if (
            loadingMoreRef.current ||
            loading ||
            !hasMoreListings
        ) {
            return;
        }

        if (!isSearching && !lastDocument) {
            return;
        }

        const version =
            requestVersionRef.current;

        loadingMoreRef.current = true;

        setLoadingMore(true);
        setLoadError("");

        try {

            // Пошукова пагінація
            if (isSearching) {
                const result =
                    await fetchSearchPage(version);

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                const nextListings =
                    mergeUniqueListings(
                        listings,
                        result.listings
                    );

                setListings(nextListings);

                setHasMoreListings(
                    result.hasMore
                );

                saveCurrentListingsCache(
                    nextListings,
                    null,
                    result.hasMore
                );

            } else {

                // Звичайна пагінація
                const result =
                    await fetchListingsPage(
                        lastDocument,
                        version
                    );

                if (
                    !result ||
                    version !== requestVersionRef.current
                ) {
                    return;
                }

                const nextListings =
                    mergeUniqueListings(
                        listings,
                        result.listings
                    );

                setListings(nextListings);

                setLastDocument(
                    result.lastDocument
                );

                setHasMoreListings(
                    result.hasMore
                );

                if (activeCategory !== "Обрані") {
                    partnerRotationRef.current =
                        result.partnerRotation;

                    partnerHasMoreRef.current =
                        result.partnerHasMore;

                    standardBufferRef.current =
                        result.standardBuffer;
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


    // UID ПОТРІБЕН ЛИШЕ ДЛЯ ОБРАНОГО

    const listingsUserId =
        activeCategory === "Обрані"
            ? currentUser?.uid
            : null;


    // ОНОВЛЕННЯ ПРИ ЗМІНІ ФІЛЬТРІВ

    useEffect(() => {
        if (!feedEnabled) return;

        requestVersionRef.current += 1;

        const version =
            requestVersionRef.current;

        searchBufferRef.current = [];
        searchCursorRef.current = null;
        searchHasMoreRef.current = true;

        partnerRotationRef.current = null;
        partnerHasMoreRef.current = true;

        standardBufferRef.current = [];

        loadingMoreRef.current = false;

        setLoadingMore(false);

        loadListings(version);

        return () => {
            requestVersionRef.current += 1;
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        feedEnabled,
        activeCategory,
        sortOrder,
        listingsUserId,
        effectiveSearch,
    ]);


    // ПУБЛІЧНИЙ ІНТЕРФЕЙС ХУКА

    return {
        listings,
        loading,
        loadingMore,
        loadError,
        hasMoreListings,
        loadMoreListings,
    };
};

export default useHomeListings;