import {
    collection,
    query,
    where,
    orderBy,
    limit,
    startAfter,
    documentId,
    getDocsFromServer,
} from "firebase/firestore";

import { db } from "../../firebase";

import {
    normalizeSearchText,
} from "./listingSearch";

import {
    getUserPartnerQueryConfig,
    matchesUserPartnerFilters,
    hasActiveUserPartnerFilters,
} from "./userListingFilters";


// НАЛАШТУВАННЯ ЗАВАНТАЖЕННЯ

export const PAGE_SIZE = 25;

export const SEARCH_BATCH_SIZE = 25;

export const MAX_SEARCH_CANDIDATES = 100;

export const MIN_SEARCH_LENGTH = 3;


// КОНФІГУРАЦІЯ СОРТУВАННЯ

const SORT_CONFIG = {

    newest: {
        field: "createdAt",
        direction: "desc",
    },

    oldest: {
        field: "createdAt",
        direction: "asc",
    },

    alphabetical: {
        field: "title",
        direction: "asc",
    },

    "views-desc": {
        field: "views",
        direction: "desc",
    },

    "views-asc": {
        field: "views",
        direction: "asc",
    },
};


// ОТРИМАННЯ ПОШУКОВИХ СЛІВ

const getSearchWords = (search) => {

    const words = [
        ...new Set(
            normalizeSearchText(search)
                .split(" ")
                .filter(Boolean)
        ),
    ];

    const hasValidWord = words.some(
        (word) =>
            word.length >= MIN_SEARCH_LENGTH
    );

    return hasValidWord
        ? words.sort()
        : [];
};


// ОСНОВНИЙ ПОШУКОВИЙ ТОКЕН

const getSearchAnchor = (words) => {

    return [...words].sort(
        (a, b) => b.length - a.length
    )[0] || "";
};


// ФОРМУВАННЯ КОНФІГУРАЦІЇ ЗАПИТУ

export const getUserListingsQueryConfig = ({

    uid,

    search = "",

    typeFilter = "Усі типи",

    statusFilter = "all",

    sortOrder = "newest",

    partnerType = "",

    partnerFilterValues = {},

}) => {

    const searchWords =
        getSearchWords(search);

    const searchAnchor =
        getSearchAnchor(searchWords);

    const sortConfig =
        SORT_CONFIG[sortOrder] ||
        SORT_CONFIG.newest;

    const partnerConfig =
        getUserPartnerQueryConfig(
            partnerType,
            partnerFilterValues
        );

    const hasPartnerFilters =
        hasActiveUserPartnerFilters(
            partnerType,
            partnerFilterValues
        );


    // Формуємо стабільний об'єкт
    // активних партнерських фільтрів

    const activePartnerValues =
        hasPartnerFilters
            ? Object.fromEntries(
                Object.entries(partnerFilterValues)
                    .filter(
                        ([, value]) =>
                            value != null &&
                            value !== "all"
                    )
                    .sort(
                        ([a], [b]) =>
                            a.localeCompare(b)
                    )
            )
            : {};


    // Перевірка необхідності
    // додаткової локальної фільтрації

    const requiresLocalFiltering =
        searchWords.length > 1 ||
        partnerConfig.requiresLocalFiltering;


    // Початковий запит без фільтрів

    const isDefaultQuery =
        searchWords.length === 0 &&
        typeFilter === "Усі типи" &&
        statusFilter === "all" &&
        sortOrder === "newest" &&
        !hasPartnerFilters;


    // Ключ для кешування комбінації

    const queryKey = isDefaultQuery
        ? "default"
        : JSON.stringify({

            search: searchWords,

            type: typeFilter,

            status: statusFilter,

            sort: sortOrder,

            partnerType: hasPartnerFilters
                ? partnerType
                : "",

            partnerFilters: activePartnerValues,

        });


    return {

        uid,

        queryKey,

        searchWords,

        searchAnchor,

        typeFilter,

        statusFilter,

        sortOrder,

        sortConfig,

        partnerType,

        partnerFilterValues: activePartnerValues,

        partnerConstraints:
            partnerConfig.constraints,

        requiresLocalFiltering,

        isDefaultQuery,
    };
};


// ПОБУДОВА FIRESTORE QUERY

export const buildUserListingsQuery = (

    config,

    cursor = null,

    pageSize = PAGE_SIZE

) => {

    if (!config?.uid) {
        throw new Error(
            "Не визначено користувача."
        );
    }

    const constraints = [

        // Завжди отримуємо лише
        // оголошення поточного користувача

        where(
            "author.uid",
            "==",
            config.uid
        ),
    ];


    // Статус оголошення

    if (config.statusFilter !== "all") {

        constraints.push(
            where(
                "status",
                "==",
                config.statusFilter
            )
        );
    }


    // Тип оголошення

    if (config.typeFilter !== "Усі типи") {

        constraints.push(
            where(
                "type",
                "==",
                config.typeFilter
            )
        );
    }


    // Спеціалізовані партнерські фільтри

    config.partnerConstraints.forEach(
        (filter) => {

            constraints.push(
                where(
                    filter.field,
                    filter.operator,
                    filter.value
                )
            );
        }
    );


    // Пошук за токенами

    if (config.searchAnchor) {

        constraints.push(
            where(
                "searchTokens",
                "array-contains",
                config.searchAnchor
            )
        );
    }


    // Сортування

    constraints.push(
        orderBy(
            config.sortConfig.field,
            config.sortConfig.direction
        )
    );


    // Додаткове сортування за ID
    // для стабільної пагінації

    constraints.push(
        orderBy(
            documentId(),
            config.sortConfig.direction
        )
    );


    // Пагінація

    if (cursor) {

        const cursorValue =
            Object.prototype.hasOwnProperty.call(
                cursor,
                "sortValue"
            )
                ? cursor.sortValue
                : config.sortConfig.field === "createdAt"
                    ? cursor.createdAt
                    : undefined;

        if (
            cursorValue === undefined ||
            !cursor.id
        ) {

            throw new Error(
                "Некоректний курсор пагінації."
            );
        }

        constraints.push(
            startAfter(
                cursorValue,
                cursor.id
            )
        );
    }


    // Обмеження кількості документів

    constraints.push(
        limit(pageSize)
    );


    return query(
        collection(db, "listings"),
        ...constraints
    );
};


// ФОРМУВАННЯ КУРСОРА ПАГІНАЦІЇ

export const getUserListingsCursor = (

    listingDocument,

    config

) => {

    if (!listingDocument) {
        return null;
    }

    return {

        id: listingDocument.id,

        sortValue: listingDocument.get(
            config.sortConfig.field
        ),
    };
};


// ЛОКАЛЬНА ПЕРЕВІРКА ОГОЛОШЕННЯ

export const matchesUserListingsQuery = (

    listing,

    config

) => {

    // Перевірка пошукових токенів

    if (config.searchWords.length > 0) {

        const tokens =
            Array.isArray(listing.searchTokens)
                ? listing.searchTokens
                : [];

        const matchesSearch =
            config.searchWords.every(
                (word) => tokens.includes(word)
            );

        if (!matchesSearch) {

            return false;
        }
    }


    // Перевірка партнерських фільтрів

    const matchesPartner =
        matchesUserPartnerFilters(

            listing,

            config.partnerType,

            config.partnerFilterValues
        );

    if (!matchesPartner) {

        return false;
    }


    return true;
};


// ОТРИМАННЯ ПОРЦІЇ ДОКУМЕНТІВ

export const fetchUserListingsCandidates = async (

    config,

    cursor = null,

    pageSize = PAGE_SIZE

) => {

    const listingsQuery =
        buildUserListingsQuery(

            config,

            cursor,

            pageSize
        );

    const snapshot =
        await getDocsFromServer(
            listingsQuery
        );

    const lastDocument =
        snapshot.docs[
            snapshot.docs.length - 1
        ] || null;


    return {

        documents: snapshot.docs,

        cursor: lastDocument
            ? getUserListingsCursor(
                lastDocument,
                config
            )
            : cursor,

        hasMore:
            snapshot.size === pageSize,

        receivedCount:
            snapshot.size,
    };
};