import {
    rules,
    validateFields,
} from "./validationRules";


export const validateProductForm = (
    form,
    {
        images,
        selectedCategory,
        retailCents,
        validDiscount,
        discountedCents,
        parsePrice,
        normalizeOrderUrl,
    }
) => {

    const newErrors = validateFields(
        {
            ...form,
            images,
            category: selectedCategory,
        },
        {

            title: [
                rules.required(
                    "Назва товару повинна містити щонайменше 3 символи."
                ),
                rules.minLength(
                    3,
                    "Назва товару повинна містити щонайменше 3 символи."
                ),
            ],

            city: [
                rules.city(
                    "Оберіть населений пункт зі списку.",
                    true
                ),
            ],

            category: [
                rules.custom(
                    (value) => Boolean(value?.id),
                    "Оберіть категорію товару."
                ),
            ],

            description: [
                rules.required(
                    "Додайте опис товару."
                ),
            ],

            retailPrice: [
                rules.custom(
                    () => retailCents !== null,
                    "Вкажіть коректну роздрібну ціну."
                ),
            ],

            orderUrl: [
                rules.custom(
                    (value) =>
                        !value.trim() ||
                        Boolean(normalizeOrderUrl(value)),

                    "Вкажіть коректне посилання, яке починається з https:// або http://."
                ),
            ],

            images: [
                rules.arrayLength(
                    1,
                    10,
                    "Додайте від 1 до 10 фотографій товару."
                ),
            ],

        }
    );


    // =====================================
    // СТАН ТОВАРУ
    // =====================================

    if (
        form.hasCondition &&
        !["new", "used"].includes(form.condition)
    ) {

        newErrors.condition =
            "Оберіть стан товару.";

    }


    // =====================================
    // ЗНИЖКА
    // =====================================

    if (form.hasDiscount) {

        if (!validDiscount) {

            newErrors.discountPercent =
                "Знижка повинна бути цілим числом від 1 до 99%.";

        } else if (
            discountedCents !== null &&
            (
                discountedCents <= 0 ||
                discountedCents >= retailCents
            )
        ) {

            newErrors.discountPercent =
                "Акційна ціна повинна бути більшою за 0 та меншою за роздрібну.";

        }

    }


    // =====================================
    // ОПТОВА ЦІНА
    // =====================================

    if (form.hasWholesalePrice) {

        const wholesaleCents =
            parsePrice(form.wholesalePrice);

        if (wholesaleCents === null) {

            newErrors.wholesalePrice =
                "Вкажіть коректну оптову ціну.";

        } else if (
            retailCents !== null &&
            wholesaleCents > retailCents
        ) {

            newErrors.wholesalePrice =
                "Оптова ціна не може перевищувати роздрібну.";

        }

    }


    // =====================================
    // ХАРАКТЕРИСТИКИ
    // =====================================

    if (form.attributes.length > 10) {

        newErrors.attributes =
            "Дозволено максимум 10 характеристик.";

    }

    form.attributes.forEach((attribute) => {

        if (!attribute.name.trim()) {

            newErrors[`attribute-${attribute.id}-name`] =
                "Вкажіть назву характеристики.";

        }

        if (!attribute.value.trim()) {

            newErrors[`attribute-${attribute.id}-value`] =
                "Вкажіть значення характеристики.";

        }

    });


    return newErrors;

};