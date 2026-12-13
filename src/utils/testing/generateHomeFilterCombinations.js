import {
    HOME_SORT_OPTIONS,
} from "../listings/homeListingsQuery";

export const generateHomeFilterCombinations = ({
    uid,
    search = "тест",
    category = "Продаж",
    partnerUid = uid,
}) => {
    if (!uid) {
        return [];
    }

    const variants = [
        {
            label: "Усі типи оголошень",
            config: {
                activeCategory: "Усі",
            },
        },
        {
            label: "Усі типи оголошень + категорія",
            config: {
                activeCategory: category,
            },
        },
        {
            label: "Звичайні оголошення",
            config: {
                listingKind: "standard",
                activeCategory: "Усі",
            },
        },
        {
            label: "Звичайні оголошення + категорія",
            config: {
                listingKind: "standard",
                activeCategory: category,
            },
        },
        {
            label: "Партнерські оголошення",
            config: {
                listingKind: "partner",
                partnerUid,
                activeCategory: "Усі",
            },
        },
        {
            label: "Партнерські оголошення + категорія",
            config: {
                listingKind: "partner",
                partnerUid,
                activeCategory: category,
            },
        },
        {
            label: "Обране",
            config: {
                activeCategory: "Обрані",
                uid,
            },
        },
        {
            label: "Загальний пошук",
            config: {
                activeCategory: "Усі",
                searchAnchor: search,
            },
        },
        {
            label: "Пошук + категорія",
            config: {
                activeCategory: category,
                searchAnchor: search,
            },
        },
    ];

    const combinations = [];

    for (const variant of variants) {
        for (const sort of HOME_SORT_OPTIONS) {
            combinations.push({
                id: String(combinations.length + 1),

                mode: "home",

                label: [
                    variant.label,
                    sort.label,
                ].join(" + "),

                config: {
                    ...variant.config,
                    sortOrder: sort.value,
                },
            });
        }
    }

    return combinations;
};