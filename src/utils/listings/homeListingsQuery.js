import {
    collection,
    query,
    where,
    orderBy,
    startAfter,
    limit,
    Timestamp,
} from "firebase/firestore";

import { db } from "../../firebase";

export const HOME_SORT_OPTIONS = [
    {
        value: "newest",
        label: "Спочатку нові",
        field: "createdAt",
        direction: "desc",
    },
    {
        value: "oldest",
        label: "Спочатку старі",
        field: "createdAt",
        direction: "asc",
    },
    {
        value: "alphabetical-asc",
        label: "Назва А–Я",
        field: "title",
        direction: "asc",
    },
    {
        value: "alphabetical-desc",
        label: "Назва Я–А",
        field: "title",
        direction: "desc",
    },
    {
        value: "views-desc",
        label: "Найбільше переглядів",
        field: "views",
        direction: "desc",
    },
    {
        value: "views-asc",
        label: "Найменше переглядів",
        field: "views",
        direction: "asc",
    },
];

export const getHomeSortConfig = (sortOrder) =>
    HOME_SORT_OPTIONS.find(
        (item) => item.value === sortOrder
    ) || HOME_SORT_OPTIONS[0];

export const buildHomeListingsQuery = (
    {
        activeCategory = "Усі",
        sortOrder = "newest",
        uid = null,
        listingKind = null,
        partnerUid = null,
        searchAnchor = null,
    },
    lastVisibleDocument = null,
    pageLimit = 20
) => {
    const constraints = [
        where("status", "==", "approved"),
        where("expiresAt", ">", Timestamp.now()),
    ];

    if (listingKind) {
        constraints.push(
            where("listingKind", "==", listingKind)
        );
    }

    if (partnerUid) {
        constraints.push(
            where("partnerUid", "==", partnerUid)
        );
    }

    if (activeCategory === "Обрані") {
        if (!uid) return null;

        constraints.push(
            where(
                "favoriteUserIds",
                "array-contains",
                uid
            )
        );
    } else {
        if (activeCategory !== "Усі") {
            constraints.push(
                where("type", "==", activeCategory)
            );
        }

        if (searchAnchor) {
            constraints.push(
                where(
                    "searchTokens",
                    "array-contains",
                    searchAnchor
                )
            );
        }
    }

    const sortConfig = getHomeSortConfig(sortOrder);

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

    constraints.push(limit(pageLimit));

    return query(
        collection(db, "listings"),
        ...constraints
    );
};