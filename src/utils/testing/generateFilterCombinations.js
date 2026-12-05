import {
    getUserListingsQueryConfig,
} from "../listings/userListingsQuery";


const SORT_OPTIONS = [
    { value: "newest", label: "Спочатку нові" },
    { value: "oldest", label: "Спочатку старі" },
    { value: "alphabetical", label: "За назвою" },
    { value: "views-desc", label: "Найбільше переглядів" },
    { value: "views-asc", label: "Найменше переглядів" },
];


const getPartnerVariants = (categoryId) => [

    // ЗВИЧАЙНИЙ КОРИСТУВАЧ

    {
        mode: "standard",
        label: "Звичайний",
        partnerType: "",
        values: {},
    },


    // НЕРУХОМІСТЬ

    {
        mode: "real_estate",
        label: "Торг",
        partnerType: "real_estate",
        values: {
            negotiable: "yes",
        },
    },

    {
        mode: "real_estate",
        label: "Будинок",
        partnerType: "real_estate",
        values: {
            propertyType: "house",
        },
    },

    {
        mode: "real_estate",
        label: "Валюта USD",
        partnerType: "real_estate",
        values: {
            currency: "USD",
        },
    },

    {
        mode: "real_estate",
        label: "Будинок + USD",
        partnerType: "real_estate",
        values: {
            propertyType: "house",
            currency: "USD",
        },
    },


    // МАГАЗИН

    {
        mode: "retail",
        label: "Зі знижкою",
        partnerType: "retail",
        values: {
            productDiscount: "yes",
        },
    },

    {
        mode: "retail",
        label: "Категорія товару",
        partnerType: "retail",
        values: {
            productCategory: categoryId,
        },
    },

    {
        mode: "retail",
        label: "Новий товар",
        partnerType: "retail",
        values: {
            productCondition: "new",
        },
    },

    {
        mode: "retail",
        label: "Категорія + стан",
        partnerType: "retail",
        values: {
            productCategory: categoryId,
            productCondition: "new",
        },
    },
];


export const generateFilterCombinations = ({

    uid,

    mode = "all",

    search = "тест",

    categoryId = "__index_test__",

}) => {

    if (!uid) {
        return [];
    }

    const combinations = [];

    const uniqueQueries = new Set();


    const partnerVariants =
        getPartnerVariants(categoryId)
            .filter(
                (variant) =>
                    mode === "all" ||
                    variant.mode === mode
            );


    for (const partner of partnerVariants) {

        for (const useSearch of [false, true]) {

            for (const useStatus of [false, true]) {

                for (const useType of [false, true]) {

                    for (const sort of SORT_OPTIONS) {

                        const config =
                            getUserListingsQueryConfig({

                                uid,

                                search:
                                    useSearch
                                        ? search
                                        : "",

                                statusFilter:
                                    useStatus
                                        ? "approved"
                                        : "all",

                                typeFilter:
                                    useType
                                        ? "Продаж"
                                        : "Усі типи",

                                sortOrder: sort.value,

                                partnerType:
                                    partner.partnerType,

                                partnerFilterValues:
                                    partner.values,

                            });


                        // Ідентифікуємо саме структуру
                        // серверного запиту

                        const signature = JSON.stringify({

                            search:
                                Boolean(config.searchAnchor),

                            status:
                                config.statusFilter !== "all",

                            type:
                                config.typeFilter !== "Усі типи",

                            partnerFields:
                                config.partnerConstraints
                                    .map((item) => [
                                        item.field,
                                        item.operator,
                                    ])
                                    .sort(),

                            sort: config.sortConfig,

                        });


                        // Не тестуємо однакові
                        // структури запитів повторно

                        if (uniqueQueries.has(signature)) {
                            continue;
                        }

                        uniqueQueries.add(signature);


                        const labels = [

                            partner.label,

                            useSearch
                                ? `Пошук: ${search}`
                                : null,

                            useStatus
                                ? "Опубліковані"
                                : null,

                            useType
                                ? "Продаж"
                                : null,

                            sort.label,

                        ].filter(Boolean);


                        combinations.push({

                            id: String(combinations.length + 1),

                            mode: partner.mode,

                            label: labels.join(" + "),

                            config,

                        });
                    }
                }
            }
        }
    }

    return combinations;
};