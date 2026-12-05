// =====================================
// ДОПОМІЖНІ ФУНКЦІЇ
// =====================================

export const isEmpty = (value) => {

    return (
        value === null ||
        value === undefined ||
        (
            typeof value === "string" &&
            value.trim() === ""
        ) ||
        (
            Array.isArray(value) &&
            value.length === 0
        )
    );

};


const toNumber = (value) => {

    if (
        isEmpty(value) ||
        !["string", "number"].includes(typeof value)
    ) {
        return NaN;
    }

    const normalized = String(value)
        .trim()
        .replace(",", ".");

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) {
        return NaN;
    }

    return Number(normalized);

};


// =====================================
// ПРАВИЛА ВАЛІДАЦІЇ
// =====================================

export const rules = {

    // Обов'язкове поле

    required: (
        message = "Заповніть це поле."
    ) => (value) => {

        return isEmpty(value)
            ? message
            : "";

    },


    // Мінімальна довжина

    minLength: (
        min,
        message = `Мінімальна кількість символів — ${min}.`
    ) => (value) => {

        if (isEmpty(value)) return "";

        return String(value).trim().length < min
            ? message
            : "";

    },


    // Максимальна довжина

    maxLength: (
        max,
        message = `Максимальна кількість символів — ${max}.`
    ) => (value) => {

        if (isEmpty(value)) return "";

        return String(value).trim().length > max
            ? message
            : "";

    },


    // Число більше нуля

    positiveNumber: (
        message = "Вкажіть число, більше за 0."
    ) => (value) => {

        if (isEmpty(value)) return "";

        const number = toNumber(value);

        return !Number.isFinite(number) || number <= 0
            ? message
            : "";

    },


    // Ціле число

    integer: (
        message = "Вкажіть ціле число."
    ) => (value) => {

        if (isEmpty(value)) return "";

        return !Number.isInteger(toNumber(value))
            ? message
            : "";

    },


    // Діапазон чисел

    numberRange: (
        min,
        max,
        message = `Вкажіть число від ${min} до ${max}.`
    ) => (value) => {

        if (isEmpty(value)) return "";

        const number = toNumber(value);

        return (
            !Number.isFinite(number) ||
            number < min ||
            number > max
        )
            ? message
            : "";

    },


    // Перевірка регулярним виразом

    pattern: (
        regex,
        message = "Некоректний формат значення."
    ) => (value) => {

        if (isEmpty(value)) return "";

        const safeRegex = new RegExp(
            regex.source,
            regex.flags.replace(/[gy]/g, "")
        );

        return !safeRegex.test(String(value).trim())
            ? message
            : "";

    },


    // Електронна пошта

    email: (
        message = "Вкажіть коректну електронну пошту."
    ) => (value) => {

        if (isEmpty(value)) return "";

        const regex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        return !regex.test(String(value).trim())
            ? message
            : "";

    },


    // Телефон
    // Передаємо регулярний вираз конкретної форми

    phone: (
        regex,
        message = "Вкажіть коректний номер телефону."
    ) => {

        return rules.pattern(regex, message);

    },


    // HTTP / HTTPS посилання

    url: (
        message = "Вкажіть коректне посилання."
    ) => (value) => {

        if (isEmpty(value)) return "";

        try {

            const normalized = String(value).trim();

            if (!/^https?:\/\//i.test(normalized)) {
                return message;
            }

            const url = new URL(normalized);

            return (
                ["http:", "https:"].includes(url.protocol) &&
                Boolean(url.hostname)
            )
                ? ""
                : message;

        } catch {

            return message;

        }

    },


    // Населений пункт

    city: (
        message = "Оберіть населений пункт зі списку.",
        requireId = false
    ) => (value) => {

        if (!value?.name?.trim()) {
            return message;
        }

        if (requireId && !value.id) {
            return message;
        }

        return "";

    },


    // Перевірка дозволених значень

    oneOf: (
        values,
        message = "Оберіть коректне значення."
    ) => (value) => {

        return values.includes(value)
            ? ""
            : message;

    },


    // Кількість елементів масиву

    arrayLength: (
        min,
        max,
        message = `Дозволено від ${min} до ${max} елементів.`
    ) => (value) => {

        if (!Array.isArray(value)) {
            return message;
        }

        return (
            value.length < min ||
            value.length > max
        )
            ? message
            : "";

    },


    // Власне правило для специфічних перевірок

    custom: (
        validator,
        message = "Некоректне значення."
    ) => (value) => {

        return validator(value)
            ? ""
            : message;

    },

};


// =====================================
// ПЕРЕВІРКА ОКРЕМОГО ПОЛЯ
// =====================================

export const validateField = (
    value,
    fieldRules = []
) => {

    for (const rule of fieldRules) {

        const error = rule(value);

        if (error) {
            return error;
        }

    }

    return "";

};


// =====================================
// ПЕРЕВІРКА ВСІЄЇ ФОРМИ
// =====================================

export const validateFields = (
    values,
    schema
) => {

    const errors = {};

    Object.entries(schema).forEach(
        ([field, fieldRules]) => {

            const error = validateField(
                values[field],
                fieldRules
            );

            if (error) {
                errors[field] = error;
            }

        }
    );

    return errors;

};