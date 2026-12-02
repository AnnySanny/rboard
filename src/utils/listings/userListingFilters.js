const ALL_OPTION = {
    value: "all",
    label: "Усі",
};

const YES_NO_OPTIONS = [
    { value: "yes", label: "Так" },
    { value: "no", label: "Ні" },
];

const getProductCategories = (
    listings,
    productCategories = []
) => {

    const categories = new Map();

    productCategories.forEach((category) => {

        if (category.id && category.name) {

            categories.set(
                String(category.id),
                category.name
            );

        }
    });

    listings.forEach((listing) => {

        if (
            listing.listingKind !== "partner" ||
            listing.partnerType !== "retail"
        ) {
            return;
        }

        const product = listing.product;

        if (
            product?.categoryId &&
            product?.categoryName
        ) {
            categories.set(
                String(product.categoryId),
                product.categoryName
            );
        }
    });

    return [...categories.entries()]
        .map(([value, label]) => ({
            value,
            label,
        }))
        .sort((a, b) =>
            a.label.localeCompare(b.label, "uk")
        );
};

// Конфігурація фільтрів за спеціалізаціями

const PARTNER_FILTER_CONFIG = {

    // НЕРУХОМІСТЬ

    real_estate: [
        {
            id: "propertyType",
            label: "Вид нерухомості",
            firestoreField: "realEstate.propertyType",
            firestoreOperator: "==",
            options: [
                { value: "house", label: "Будинок" },
                { value: "land", label: "Земельна ділянка" },
                { value: "commercial", label: "Комерційна нерухомість" },
            ],

            matches: (listing, value) =>
                listing.realEstate?.propertyType === value,
        },

        {
            id: "currency",
            label: "Валюта",
            firestoreField: "realEstate.currency",
            firestoreOperator: "==",
            options: [
                { value: "UAH", label: "Гривня" },
                { value: "USD", label: "Долар" },
                { value: "EUR", label: "Євро" },
            ],

            matches: (listing, value) =>
                listing.realEstate?.currency === value,
        },

        {
            id: "negotiable",
            label: "Можливість торгу",

            options: YES_NO_OPTIONS,

            matches: (listing, value) =>
                Boolean(listing.realEstate?.negotiable) ===
                (value === "yes"),
        },
    ],

    // МАГАЗИНИ ТА ТОРГІВЛЯ

    retail: [
        {
            id: "productCategory",
            label: "Категорія товару",

            firestoreField: "product.categoryId",
            firestoreOperator: "==",
            getOptions: getProductCategories,

            matches: (listing, value) =>
                String(listing.product?.categoryId) === value,
        },

        {
            id: "productCondition",
            label: "Стан товару",
            firestoreField: "product.condition",
            firestoreOperator: "==",
            options: [
                { value: "new", label: "Новий" },
                { value: "used", label: "Вживаний" },
            ],

            matches: (listing, value) =>
                listing.product?.condition === value,
        },

        {
            id: "productDiscount",
            label: "Знижка",

            options: [
                { value: "yes", label: "Зі знижкою" },
                { value: "no", label: "Без знижки" },
            ],

            matches: (listing, value) => {

                const discount = Number(
                    listing.product?.discountPercent ?? 0
                );

                const hasDiscount =
                    discount > 0 && discount < 100;

                return hasDiscount === (value === "yes");
            },
        },

        {
            id: "wholesalePrice",
            label: "Оптова ціна",

            options: [
                { value: "yes", label: "Є оптова ціна" },
                { value: "no", label: "Немає оптової ціни" },
            ],

            matches: (listing, value) => {

                const price =
                    listing.product?.wholesalePriceCents;

                const hasWholesalePrice =
                    Number.isSafeInteger(price) &&
                    price > 0;

                return hasWholesalePrice === (value === "yes");
            },
        },
    ],
};

const getFilterConfig = (partnerType) =>
    Object.prototype.hasOwnProperty.call(
        PARTNER_FILTER_CONFIG,
        partnerType
    )
        ? PARTNER_FILTER_CONFIG[partnerType]
        : [];

// Формування фільтрів для інтерфейсу

export const getUserPartnerFilters = ({
    partnerType,
    listings = [],
    productCategories = [],
    values = {},
    onChange,
}) => {

    return getFilterConfig(partnerType).map((filter) => {

        const options = filter.getOptions
            ? filter.getOptions(
                listings,
                productCategories
            )
            : filter.options;

        const value = values[filter.id] ?? "all";

        return {
            id: filter.id,
            label: filter.label,

            value,
            defaultValue: "all",

            options: [
                ALL_OPTION,
                ...options,
            ],

            onChange: (value) =>
                onChange(filter.id, value),
        };
    });
};

// Перевірка наявності активних партнерських фільтрів

export const hasActiveUserPartnerFilters = (
    partnerType,
    values = {}
) => {

    return getFilterConfig(partnerType).some(
        (filter) =>
            (values[filter.id] ?? "all") !== "all"
    );
};

// Фільтрація оголошень

export const matchesUserPartnerFilters = (
    listing,
    partnerType,
    values = {}
) => {

    const activeFilters = getFilterConfig(partnerType)
        .filter(
            (filter) =>
                (values[filter.id] ?? "all") !== "all"
        );

    if (activeFilters.length === 0) {
        return true;
    }

    if (
        listing.listingKind !== "partner" ||
        listing.partnerType !== partnerType
    ) {
        return false;
    }

    return activeFilters.every((filter) =>
        filter.matches(
            listing,
            values[filter.id]
        )
    );
};
// Формування конфігурації серверної
// та локальної фільтрації

export const getUserPartnerQueryConfig = (
    partnerType,
    values = {}
) => {

    const activeFilters = getFilterConfig(partnerType)
        .filter(
            (filter) =>
                (values[filter.id] ?? "all") !== "all"
        );

    const constraints = [];

    let requiresLocalFiltering = false;

    // Якщо партнерські фільтри не вибрано,
    // показуємо всі типи оголошень користувача

    if (activeFilters.length === 0) {

        return {
            constraints,
            requiresLocalFiltering,
        };
    }

    // Якщо вибрано спеціалізований фільтр,
    // працюємо лише з відповідними
    // партнерськими оголошеннями

    constraints.push(
        {
            field: "listingKind",
            operator: "==",
            value: "partner",
        },
        {
            field: "partnerType",
            operator: "==",
            value: partnerType,
        }
    );

    activeFilters.forEach((filter) => {

        const value = values[filter.id];

        // Серверна фільтрація

        if (filter.firestoreField) {

            constraints.push({
                field: filter.firestoreField,
                operator:
                    filter.firestoreOperator || "==",
                value,
            });

            return;
        }

        // Локальна фільтрація

        requiresLocalFiltering = true;
    });

    return {
        constraints,
        requiresLocalFiltering,
    };
};