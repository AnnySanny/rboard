import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { auth } from "../firebase";

import {
    getCachedListings,
    saveCachedListings,
    invalidateUserListingsCache,
    invalidateUserListingsQueryCache,
} from "../utils/cache/userListingsCache";

import {
    PAGE_SIZE,
    SEARCH_BATCH_SIZE,
    MAX_SEARCH_CANDIDATES,
    getUserListingsQueryConfig,
    fetchUserListingsCandidates,
    matchesUserListingsQuery,
} from "../utils/listings/userListingsQuery";


const SEARCH_DELAY = 500;


const useUserListings = ({

    uid,

    search = "",

    typeFilter = "Усі типи",

    statusFilter = "all",

    sortOrder = "newest",

    partnerType = "",
    includePartnerListings = true,
    partnerFilterValues = {},

    normalizeListing,

}) => {

    const sessionRef = useRef(null);

    const [snapshot, setSnapshot] =
        useState(null);

    const [reloadVersion, setReloadVersion] =
        useState(0);

    const [debouncedSearch, setDebouncedSearch] =
        useState({
            uid,
            value: search,
        });


    // ЗАТРИМКА ПОШУКУ

    useEffect(() => {

        const timeout = setTimeout(() => {

            setDebouncedSearch({
                uid,
                value: search,
            });

        }, SEARCH_DELAY);

        return () => clearTimeout(timeout);

    }, [uid, search]);


    const effectiveSearch =
        !search.trim()
            ? ""
            : debouncedSearch.uid === uid
                ? debouncedSearch.value
                : "";


    const isSearchPending =
        search.trim() !== effectiveSearch.trim();


    // КЛЮЧ ПОТОЧНОЇ КОМБІНАЦІЇ

    const { queryKey } =
        getUserListingsQueryConfig({

            uid,

            search: effectiveSearch,

            typeFilter,

            statusFilter,

            sortOrder,

            partnerType,

            partnerFilterValues,
            includePartnerListings,
        });


    // СТАБІЛЬНА КОНФІГУРАЦІЯ ЗАПИТУ

    const config = useMemo(() => {

        if (
            queryKey === "default" ||
            queryKey === "standard"
        ) {
            return getUserListingsQueryConfig({
                uid,
                includePartnerListings:
                    queryKey === "default",
            });
        }

        const params = JSON.parse(queryKey);

        return getUserListingsQueryConfig({

            uid,

            search: params.search.join(" "),

            typeFilter: params.type,

            statusFilter: params.status,

            sortOrder: params.sort,

            partnerType: params.partnerType,

            partnerFilterValues:
                params.partnerFilters,
            includePartnerListings:
                params.includePartnerListings,
        });

    }, [uid, queryKey]);


    // ПЕРЕВІРКА АКТУАЛЬНОСТІ СЕСІЇ

    const isCurrentSession = useCallback(
        (session) => {

            return Boolean(
                session &&
                sessionRef.current === session &&
                auth.currentUser?.uid === session.uid
            );

        },
        []
    );


    // ОНОВЛЕННЯ ІНТЕРФЕЙСУ

    const publishSession = useCallback(
        (session) => {

            if (!isCurrentSession(session)) {
                return;
            }

            setSnapshot({

                uid: session.uid,

                queryKey: session.queryKey,

                listings: session.items.slice(
                    0,
                    session.visibleCount
                ),

                loadedCount: session.items.length,

                hasMore:
                    session.visibleCount <
                    session.items.length ||
                    session.buffer.length > 0 ||
                    session.hasMore,

                loading:
                    session.initialLoading,

                loadingMore:
                    session.loading &&
                    !session.initialLoading,

                loadError:
                    session.loadError,

                loadMoreError:
                    session.loadMoreError,

            });

        },
        [isCurrentSession]
    );


    // ЗАВАНТАЖЕННЯ СТОРІНКИ РЕЗУЛЬТАТІВ

    const loadPage = useCallback(async (

        session,

        targetCount,

        initial = false

    ) => {

        if (
            !isCurrentSession(session) ||
            session.loading
        ) {
            return false;
        }

        session.loading = true;

        session.initialLoading = initial;

        session.targetCount = targetCount;

        session.loadError = "";

        session.loadMoreError = "";

        publishSession(session);


        try {

            const existingIds = new Set(
                session.items.map(
                    (listing) => listing.id
                )
            );

            let checkedCandidates = 0;


            // Завантажуємо лише необхідну
            // кількість результатів

            while (

                session.items.length < targetCount &&

                checkedCandidates <
                MAX_SEARCH_CANDIDATES

            ) {

                if (!isCurrentSession(session)) {
                    return false;
                }


                // Якщо буфер порожній —
                // отримуємо наступну порцію

                if (session.buffer.length === 0) {

                    if (!session.hasMore) {
                        break;
                    }

                    const remainingCandidates =
                        MAX_SEARCH_CANDIDATES -
                        checkedCandidates;


                    const batchSize = Math.min(

                        session.config.requiresLocalFiltering
                            ? SEARCH_BATCH_SIZE
                            : targetCount -
                            session.items.length,

                        remainingCandidates
                    );


                    const result =
                        await fetchUserListingsCandidates(

                            session.config,

                            session.cursor,

                            batchSize
                        );


                    // Поки виконувався запит,
                    // користувач міг змінити фільтри

                    if (!isCurrentSession(session)) {
                        return false;
                    }


                    session.buffer =
                        result.documents.map(
                            normalizeListing
                        );

                    session.cursor =
                        result.cursor;

                    session.hasMore =
                        result.hasMore;


                    // Термін дії кешу починається
                    // з першого успішного запиту

                    if (!session.cachedAt) {

                        session.cachedAt = Date.now();
                    }


                    if (
                        session.buffer.length === 0
                    ) {
                        break;
                    }
                }


                // Перевіряємо кандидатів із буфера

                while (

                    session.buffer.length > 0 &&

                    session.items.length < targetCount &&

                    checkedCandidates <
                    MAX_SEARCH_CANDIDATES

                ) {

                    const listing =
                        session.buffer.shift();

                    checkedCandidates++;


                    // Не повертаємо видалені оголошення

                    if (
                        session.deletedIds.has(
                            listing.id
                        )
                    ) {
                        continue;
                    }


                    // Захист від дублікатів

                    if (
                        existingIds.has(listing.id)
                    ) {
                        continue;
                    }


                    // Перевірка пошуку
                    // та партнерських фільтрів

                    if (
                        !matchesUserListingsQuery(

                            listing,

                            session.config
                        )
                    ) {
                        continue;
                    }


                    existingIds.add(listing.id);

                    session.items.push(listing);
                }
            }


            return true;


        } catch (error) {

            if (!isCurrentSession(session)) {
                return false;
            }

            console.error(
                "Помилка завантаження власних оголошень:",
                error
            );


            if (
                initial &&
                session.items.length === 0
            ) {

                session.loadError =
                    "Не вдалося завантажити ваші оголошення.";

            } else {

                session.loadMoreError =
                    "Не вдалося завантажити наступні оголошення.";
            }

            return false;


        } finally {

            session.loading = false;

            session.initialLoading = false;


            if (isCurrentSession(session)) {

                session.visibleCount = Math.min(

                    targetCount,

                    session.items.length
                );


                // Зберігаємо результати,
                // курсор та невикористаний буфер

                if (session.cachedAt) {

                    saveCachedListings(

                        session,

                        session.queryKey
                    );
                }

                publishSession(session);
            }
        }

    }, [
        isCurrentSession,
        publishSession,
        normalizeListing,
    ]);


    // СТВОРЕННЯ СЕСІЇ ПРИ ЗМІНІ ФІЛЬТРІВ

    useEffect(() => {

        sessionRef.current = null;

        if (!config.uid) {

            setSnapshot(null);

            return;
        }


        const cached = getCachedListings(

            config.uid,

            config.queryKey
        );


        const session = {

            uid: config.uid,

            queryKey: config.queryKey,

            config,


            items: cached?.listings || [],

            buffer: cached?.buffer || [],

            cursor: cached?.cursor || null,

            hasMore: cached?.hasMore ?? true,

            cachedAt: cached?.cachedAt || 0,


            visibleCount: cached

                ? Math.min(
                    PAGE_SIZE,
                    cached.listings.length
                )

                : 0,


            targetCount: PAGE_SIZE,

            loading: false,

            initialLoading: !cached,

            loadError: "",

            loadMoreError: "",

            deletedIds: new Set(),

        };


        sessionRef.current = session;


        // Повертаємо результати з кешу

        publishSession(session);


        let timeout = null;


        if (!cached) {

            // Початкове завантаження

            timeout = setTimeout(() => {

                loadPage(
                    session,
                    PAGE_SIZE,
                    true
                );

            }, 0);
        }


        return () => {

            if (timeout !== null) {

                clearTimeout(timeout);
            }

            if (sessionRef.current === session) {

                sessionRef.current = null;
            }
        };

    }, [
        config,
        reloadVersion,
        loadPage,
        publishSession,
    ]);


    // ЗАВАНТАЖИТИ ЩЕ

    const loadMore = useCallback(() => {

        const session = sessionRef.current;

        if (

            !isCurrentSession(session) ||

            session.loading ||

            session.initialLoading

        ) {

            return Promise.resolve(false);
        }


        const hasMoreResults =

            session.visibleCount <
            session.items.length ||

            session.buffer.length > 0 ||

            session.hasMore;


        if (!hasMoreResults) {

            return Promise.resolve(false);
        }


        return loadPage(

            session,

            session.visibleCount + PAGE_SIZE
        );

    }, [
        isCurrentSession,
        loadPage,
    ]);


    // ПОВТОРЕННЯ ПІСЛЯ ПОМИЛКИ

    const retry = useCallback(() => {

        const session = sessionRef.current;

        if (
            !isCurrentSession(session) ||
            session.loading
        ) {
            return Promise.resolve(false);
        }

        return loadPage(

            session,

            session.targetCount,

            Boolean(session.loadError)
        );

    }, [
        isCurrentSession,
        loadPage,
    ]);


    // ВИДАЛЕННЯ ОГОЛОШЕННЯ ЗІ СПИСКУ
    // ПІСЛЯ УСПІШНОГО ВИДАЛЕННЯ НА СЕРВЕРІ

    const removeListing = useCallback((

        listingId,

        ownerUid

    ) => {

        if (!listingId || !ownerUid) {
            return;
        }


        // Очищаємо всі комбінації
        // пошуку та фільтрації

        invalidateUserListingsCache(ownerUid);


        const session = sessionRef.current;

        if (
            !isCurrentSession(session) ||
            session.uid !== ownerUid
        ) {
            return;
        }


        session.deletedIds.add(listingId);


        session.items = session.items.filter(

            (listing) =>
                listing.id !== listingId
        );


        session.buffer = session.buffer.filter(

            (listing) =>
                listing.id !== listingId
        );


        session.visibleCount = Math.min(

            session.visibleCount,

            session.items.length
        );


        // Заново зберігаємо лише
        // актуальну комбінацію

        saveCachedListings(

            session,

            session.queryKey
        );

        publishSession(session);

    }, [
        isCurrentSession,
        publishSession,
    ]);


    // ПРИМУСОВЕ ОНОВЛЕННЯ ПОТОЧНОГО ЗАПИТУ

    const reload = useCallback(() => {

        if (
            !uid ||
            auth.currentUser?.uid !== uid
        ) {
            return;
        }


        invalidateUserListingsQueryCache(

            uid,

            queryKey
        );


        sessionRef.current = null;

        setSnapshot(null);


        setReloadVersion(

            (previous) => previous + 1
        );

    }, [
        uid,
        queryKey,
    ]);


    // НЕ ПОКАЗУЄМО РЕЗУЛЬТАТИ
    // ПОПЕРЕДНЬОЇ КОМБІНАЦІЇ ФІЛЬТРІВ

    const currentSnapshot =

        snapshot?.uid === uid &&

            snapshot?.queryKey === queryKey

            ? snapshot

            : null;


    return {

        listings:
            currentSnapshot?.listings || [],

        loadedCount:
            currentSnapshot?.loadedCount || 0,

        hasMore:
            currentSnapshot?.hasMore ?? false,

        loading:
            currentSnapshot?.loading ?? Boolean(uid),

        loadingMore:
            currentSnapshot?.loadingMore ?? false,

        loadError:
            currentSnapshot?.loadError || "",

        loadMoreError:
            currentSnapshot?.loadMoreError || "",

        effectiveSearch,

        isSearchPending,

        queryKey,

        isDefaultQuery:
            config.isDefaultQuery,

        loadMore,

        retry,

        removeListing,

        reload,

    };
};


export default useUserListings;