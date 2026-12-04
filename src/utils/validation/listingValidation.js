import {
    rules,
    validateFields,
} from "./validationRules";

import {
    isValidGuestContact,
} from "../listings/contactUtils";

import {
    MAX_ADDITIONAL_LINKS,
    parseAdditionalLink,
} from "../listings/additionalLinks";


export const validateListingForm = (
    form,
    {
        isAuthenticated,
        listingTypes,
        emailRegex,
        phoneRegex,
    }
) => {

    const newErrors = validateFields(form, {

        authorName: [
            rules.required(
                "Вкажіть ваше ім’я."
            ),
            rules.minLength(
                2,
                "Ім’я повинно містити щонайменше 2 символи."
            ),
            rules.maxLength(
                80,
                "Ім’я не може перевищувати 80 символів."
            ),
        ],

        contact: [
            rules.required(
                "Вкажіть спосіб зв’язку."
            ),

            rules.custom(
                (value) => {

                    const contact = value.trim();

                    return isAuthenticated
                        ? emailRegex.test(contact) ||
                          phoneRegex.test(contact)
                        : isValidGuestContact(contact);

                },

                isAuthenticated
                    ? "Введіть коректну пошту або номер телефону."
                    : "Вкажіть коректний номер телефону, електрону пошту або посилання на соцмережу."
            ),
        ],

        title: [
            rules.required(
                "Вкажіть назву оголошення."
            ),
            rules.minLength(
                5,
                "Назва повинна містити щонайменше 5 символів."
            ),
            rules.maxLength(
                120,
                "Назва не може перевищувати 120 символів."
            ),
        ],

        type: [
            rules.custom(
                (value) => Boolean(value),
                "Оберіть тип оголошення."
            ),
            rules.oneOf(
                listingTypes,
                "Оберіть коректний тип оголошення."
            ),
        ],

        city: [
            rules.custom(
                (value) => Boolean(value?.name),
                "Оберіть місто зі списку."
            ),
        ],

        street: [
            rules.maxLength(
                120,
                "Назва вулиці не може перевищувати 120 символів."
            ),
        ],

        comment: [
            rules.maxLength(
                1500,
                "Коментар не може перевищувати 1500 символів."
            ),
        ],

    });


    // ДОДАТКОВІ КОНТАКТИ

    if (isAuthenticated) {

        const enabledAdditionalContacts =
            Object.values(
                form.additionalContacts
            ).filter(
                (contact) => contact.enabled
            );

        const hasEmptyAdditionalContact =
            enabledAdditionalContacts.some(
                (contact) => !contact.value.trim()
            );

        if (hasEmptyAdditionalContact) {

            newErrors.additionalContacts =
                "Заповніть усі вибрані способи зв’язку або вимкніть їх.";

        }

    }


    // ДОДАТКОВІ ПОСИЛАННЯ

    if (isAuthenticated) {

        const filledLinks = form.additionalLinks
            .map((link) => link.trim())
            .filter(Boolean);

        const parsedLinks = filledLinks.map(
            parseAdditionalLink
        );

        if (
            form.additionalLinks.length >
            MAX_ADDITIONAL_LINKS
        ) {

            newErrors.additionalLinks =
                "Можна додати не більше 5 посилань.";

        } else if (

            parsedLinks.some(
                (link) =>
                    !link || link.url.length > 500
            )

        ) {

            newErrors.additionalLinks =
                "Перевірте адреси посилань. Дозволені лише коректні HTTP/HTTPS URL до 500 символів.";

        } else if (

            new Set(
                parsedLinks.map((link) => link.url)
            ).size !== parsedLinks.length

        ) {

            newErrors.additionalLinks =
                "Однакові посилання не можна додавати двічі.";

        }

    }


    return newErrors;

};