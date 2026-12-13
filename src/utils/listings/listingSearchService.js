import { getDocs } from "firebase/firestore";

import {
    buildHomeListingsQuery,
} from "./homeListingsQuery";

import {
    mapListingDocument,
} from "./listingMapper";

const SEARCH_BATCH_SIZE = 40;
const MAX_SEARCH_CANDIDATES = 240;

export const createListingSearchService = ({
    activeCategory,
    sortOrder,
    uid,
    searchAnchor,
    searchWords,
    isListingActive,
    requestVersionRef,
    searchBufferRef,
    searchCursorRef,
    searchHasMoreRef,
    pageSize = 20,
}) => {

    // Формування пошукового запиту
    const buildSearchQuery = (
        lastVisibleDocument = null
    ) => {
        return buildHomeListingsQuery(
            {
                activeCategory,
                sortOrder,
                uid,
                searchAnchor,
            },
            lastVisibleDocument,
            SEARCH_BATCH_SIZE
        );
    };

    // Перевірка відповідності пошуку
    const matchesSearch = (listingDocument) => {
        const data = listingDocument.data();

        if (!isListingActive(data.expiresAt)) {
            return false;
        }

        if (
            activeCategory !== "Обрані" &&
            searchWords.length === 1
        ) {
            return true;
        }

        const tokens = Array.isArray(data.searchTokens)
            ? data.searchTokens
            : [];

        return searchWords.every((word) =>
            tokens.includes(word)
        );
    };

    // Завантаження сторінки пошукових результатів
    const fetchSearchPage = async (version) => {
        const found = [];

        let cursor = searchCursorRef.current;

        let buffer = [
            ...searchBufferRef.current
        ];

        let hasMore =
            searchHasMoreRef.current;

        let checkedCandidates = 0;

        while (
            found.length < pageSize &&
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
                    snapshot.docs.length ===
                    SEARCH_BATCH_SIZE;

                if (snapshot.empty) {
                    break;
                }
            }

            while (
                buffer.length > 0 &&
                found.length < pageSize &&
                checkedCandidates <
                    MAX_SEARCH_CANDIDATES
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

    return {
        fetchSearchPage,
    };
};