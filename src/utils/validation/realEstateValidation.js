import {
    rules,
    validateFields,
} from "./validationRules";

const isPositiveNumber = (value) =>
    String(value).trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;

const isValidPhone = (value) => {
    const phone = value.replace(/\D/g, "");

    return /^(380\d{9}|0\d{9})$/.test(phone);
};

const normalizePhone = (phone) => {
    const digits = phone.replace(/\D/g, "");

    return digits.startsWith("0")
        ? `38${digits}`
        : digits;
};

const isValidFacebookUrl = (value) => {
    try {
        const url = new URL(value.trim());

        return (
            url.protocol === "https:" &&
            (
                url.hostname === "facebook.com" ||
                url.hostname.endsWith(".facebook.com")
            )
        );
    } catch {
        return false;
    }
};

export const validateRealEstateForm = (
    form,
    {
        images,
        timecodeToSeconds,
    }
) => {

    const newErrors = validateFields(form, {

        title: [
            rules.required(
                "Вкажіть назву оголошення."
            ),
            rules.minLength(
                5,
                "Назва оголошення повинна містити щонайменше 5 символів."
            ),
        ],

        propertyType: [
            rules.oneOf(
                ["house", "land", "commercial"],
                "Оберіть тип нерухомості."
            ),
        ],

        city: [
            rules.city(),
        ],

        price: [
            rules.custom(
                isPositiveNumber,
                "Вкажіть коректну ціну, більшу за 0."
            ),
        ],

        currency: [
            rules.oneOf(
                ["USD", "EUR", "UAH"],
                "Оберіть валюту."
            ),
        ],

    });


    // БУДИНОК ТА КОМЕРЦІЙНА НЕРУХОМІСТЬ

    if (
        ["house", "commercial"].includes(
            form.propertyType
        )
    ) {

        if (
            form.buildingArea !== "" &&
            !isPositiveNumber(form.buildingArea)
        ) {
            newErrors.buildingArea =
                form.propertyType === "commercial"
                    ? "Площа приміщення має бути більшою за 0."
                    : "Площа будинку має бути більшою за 0.";
        }

        if (
            form.floors !== "" &&
            (
                !Number.isInteger(Number(form.floors)) ||
                Number(form.floors) < 1
            )
        ) {
            newErrors.floors =
                "Кількість поверхів має бути цілим числом від 1.";
        }

        if (
            form.landArea !== "" &&
            !isPositiveNumber(form.landArea)
        ) {
            newErrors.landArea =
                "Площа земельної ділянки має бути більшою за 0.";
        }

    }


    // ЗЕМЕЛЬНА ДІЛЯНКА

    if (form.propertyType === "land") {

        if (!isPositiveNumber(form.landArea)) {
            newErrors.landArea =
                "Вкажіть коректну площу земельної ділянки.";
        }

        if (
            !["total", "per_sotka"].includes(
                form.priceMode
            )
        ) {
            newErrors.priceMode =
                "Оберіть тип ціни земельної ділянки.";
        }

    }


    // КОНТАКТНІ ТЕЛЕФОНИ

    const contact = form.contact.trim();

    const secondContact =
        form.secondContact.trim();

    if (!contact && !secondContact) {
        newErrors.contact =
            "Вкажіть хоча б один контактний номер.";
    }

    if (contact && !isValidPhone(contact)) {
        newErrors.contact =
            "Основний номер телефону має неправильний формат.";
    }

    if (
        secondContact &&
        !isValidPhone(secondContact)
    ) {
        newErrors.secondContact =
            "Другий номер телефону має неправильний формат.";
    }

    if (
        contact &&
        secondContact &&
        isValidPhone(contact) &&
        isValidPhone(secondContact) &&
        normalizePhone(contact) ===
            normalizePhone(secondContact)
    ) {
        newErrors.secondContact =
            "Контактні номери не повинні дублюватися.";
    }


    // ФОТОГРАФІЇ АБО ВІДЕО

    if (
        images.length === 0 &&
        !(
            form.hasVideoReview &&
            isValidFacebookUrl(form.videoUrl)
        )
    ) {
        newErrors.images =
            "Додайте хоча б одну фотографію або Facebook-відео.";
    }


    // ВІДЕООГЛЯД ТА ТАЙМКОДИ

    if (form.hasVideoReview) {

        const videoErrors = [];

        if (!isValidFacebookUrl(form.videoUrl)) {
            videoErrors.push(
                "Вкажіть коректне HTTPS-посилання на Facebook-відео."
            );
        }

        const usedSeconds = new Set();

        form.videoTimecodes.forEach((item, index) => {

            const seconds =
                timecodeToSeconds(item.time);

            if (seconds === null) {
                videoErrors.push(
                    `Таймкод №${index + 1}: неправильний формат часу.`
                );
            }

            if (!item.title?.trim()) {
                videoErrors.push(
                    `Таймкод №${index + 1}: вкажіть назву фрагмента.`
                );
            }

            if (seconds !== null) {

                if (usedSeconds.has(seconds)) {
                    videoErrors.push(
                        `Таймкод №${index + 1}: цей час уже використовується.`
                    );
                }

                usedSeconds.add(seconds);

            }

            if (
                !["none", "right", "left"].includes(
                    item.rotation || "none"
                )
            ) {
                videoErrors.push(
                    `Таймкод №${index + 1}: некоректний поворот відео.`
                );
            }

        });

        if (videoErrors.length > 0) {
            newErrors.video = videoErrors.join("\n");
        }

    }

    return newErrors;

};