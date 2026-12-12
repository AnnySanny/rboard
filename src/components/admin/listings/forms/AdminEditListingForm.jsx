import { useState } from "react";
import Swal from "sweetalert2";

import {
    deleteField,
    doc,
    serverTimestamp,
    updateDoc,
    Timestamp,
} from "firebase/firestore";
import {
    createAdminLog,
    ADMIN_LOG_ACTIONS,
} from "../../../../utils/admin/adminLogger";
import { db } from "../../../../firebase";
import {
    invalidateHomeListingsCache,
    invalidateHomeListingCache,
} from "../../../../utils/cache/homeListingsCache";
import CityAutocomplete from "../../../listings/forms/CityAutocomplete";
import ListingImageUploader from "../../../listings/media/ListingImageUploader";
import ListingContacts from "../../../listings/details/ListingContacts";
import ListingAdditionalLinks from "../../../listings/forms/ListingAdditionalLinks";

import {
    MAX_ADDITIONAL_LINKS,
    parseAdditionalLink,
} from "../../../../utils/listings/additionalLinks";
import {
    buildListingSearchTokens,
} from "../../../../utils/listings/listingSearch";
const LISTING_TYPES = [
    "Продаж",
    "Купівля",
    "Оренда",
    "Послуга",
    "Робота",
    "Питання",
    "Обмін",
    "Віддам безкоштовно",
    "Загублено / знайдено",
    "Подія",
    "Оголошення громади",
    "Інше",
];
const LISTING_LIFETIME_DAYS = 7;
const CLOUDINARY_CLOUD_NAME = "djjhf64uc";
const CLOUDINARY_UPLOAD_PRESET = "user_photos";

const emailRegex =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const phoneRegex =
    /^\+?[0-9\s\-()]{9,20}$/;

const uploadToCloudinary = async (file) => {
    const formData = new FormData();

    formData.append("file", file);
    formData.append(
        "upload_preset",
        CLOUDINARY_UPLOAD_PRESET
    );

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error?.message ||
            "Не вдалося завантажити фотографію"
        );
    }

    return {
        imageUrl: data.secure_url,
        imagePublicId: data.public_id,
    };
};
const notifyUsersAboutListing = async (listingId) => {
    try {
        const response = await fetch(
            "/.netlify/functions/notify-users",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    listingId,
                }),
            }
        );

        if (!response.ok) {
            console.error(
                "Не вдалося надіслати Telegram-сповіщення."
            );
        }
    } catch (error) {
        console.error(
            "Помилка Telegram-розсилки:",
            error
        );
    }
};
const normalizeName = (name) => {
    return name
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
};

const normalizeContact = (contact) => {
    const normalizedValue =
        contact.trim().toLowerCase();

    if (emailRegex.test(normalizedValue)) {
        return normalizedValue;
    }

    let phone =
        normalizedValue.replace(/\D/g, "");

    if (phone.startsWith("380")) {
        phone = `+${phone}`;
    } else if (phone.startsWith("0")) {
        phone = `+38${phone}`;
    } else if (phone.length > 0) {
        phone = `+${phone}`;
    }

    return phone;
};

const getCleanCity = (city) => {
    return {
        id: city?.id ?? null,
        name: city?.name?.trim() || "",
        region: city?.region?.trim() || "",
        district:
            city?.district?.trim() || "",
        latitude:
            city?.latitude ?? null,
        longitude:
            city?.longitude ?? null,
    };
};
const createInitialAdditionalContacts = (
    additionalContacts = {}
) => {
    const getContact = (key) => {
        const contact =
            additionalContacts?.[key];

        // Старий формат:
        // telegram: "@username"
        if (typeof contact === "string") {
            return {
                enabled:
                    Boolean(contact.trim()),
                value: contact,
            };
        }

        // Новий/об'єктний формат:
        // telegram: {
        //     enabled: true,
        //     value: "@username"
        // }
        if (
            contact &&
            typeof contact === "object"
        ) {
            const value =
                typeof contact.value === "string"
                    ? contact.value
                    : "";

            return {
                enabled:
                    contact.enabled === true ||
                    Boolean(value.trim()),
                value,
            };
        }

        return {
            enabled: false,
            value: "",
        };
    };

    return {
        instagram:
            getContact("instagram"),

        telegram:
            getContact("telegram"),

        viber:
            getContact("viber"),

        whatsapp:
            getContact("whatsapp"),

        facebook:
            getContact("facebook"),
        tiktok:
            getContact("tiktok"),
    };
};
const AdminEditListingForm = ({
    listing,
    onSuccess,
}) => {
    const [form, setForm] = useState({
        authorName:
            listing.authorName || "",

        contact:
            listing.contactOriginal ||
            listing.contact ||
            "",

        title:
            listing.title || "",

        type:
            listing.type || "",

        city:
            listing.city || null,

        street:
            listing.street || "",

        comment:
            listing.comment || "",
        additionalContacts:
            createInitialAdditionalContacts(
                listing.additionalContacts
            ),
        additionalLinks:
            Array.isArray(listing.additionalLinks)
                ? listing.additionalLinks.filter(
                    (link) => typeof link === "string"
                )
                : [],
    });
    const [hidePhone, setHidePhone] =
        useState(listing.hidePhone === true);
    /*
     * Старі фотографії перетворюємо
     * у формат, який розуміє
     * ListingImageUploader.
     */
    const [images, setImages] = useState(
        Array.isArray(listing.images)
            ? listing.images.map(
                (image, index) => ({
                    ...image,

                    id:
                        image.imagePublicId ||
                        `existing-${index}`,

                    previewUrl:
                        image.imageUrl,

                    isExisting: true,
                })
            )
            : []
    );

    const [errors, setErrors] =
        useState({});

    const [submitting, setSubmitting] =
        useState(false);
    // Поточний стан публікації
    const [publishImmediately, setPublishImmediately] =
        useState(listing.status === "approved");

    // Telegram за замовчуванням вимкнений,
    // щоб уникнути випадкової повторної розсилки.
    const [notifyTelegram, setNotifyTelegram] =
        useState(false);
    const handleChange = (event) => {
        const { name, value } =
            event.target;

        setForm((previousForm) => ({
            ...previousForm,
            [name]: value,
        }));

        setErrors((previousErrors) => ({
            ...previousErrors,
            [name]: "",
        }));
    };

    const handleCityChange = (city) => {
        setForm((previousForm) => ({
            ...previousForm,
            city,
        }));

        setErrors((previousErrors) => ({
            ...previousErrors,
            city: "",
        }));
    };
    const handleAdditionalContactsChange = (
        additionalContacts
    ) => {
        setForm((previousForm) => ({
            ...previousForm,
            additionalContacts,
        }));

        setErrors((previousErrors) => ({
            ...previousErrors,
            additionalContacts: "",
        }));
    };
    const handleAdditionalLinksChange = (additionalLinks) => {
        setForm((previousForm) => ({
            ...previousForm,
            additionalLinks,
        }));

        setErrors((previousErrors) => ({
            ...previousErrors,
            additionalLinks: "",
        }));
    };
    const getCleanAdditionalContacts = () => {
        return Object.entries(
            form.additionalContacts
        ).reduce(
            (result, [key, contact]) => {
                const value =
                    contact.value.trim();

                if (
                    !contact.enabled ||
                    !value
                ) {
                    return result;
                }

                // Viber та WhatsApp —
                // телефонні номери
                if (
                    key === "viber" ||
                    key === "whatsapp"
                ) {
                    result[key] =
                        normalizeContact(value);

                    return result;
                }

                // Telegram може бути:
                // @username
                // t.me/username
                // telegram.me/username
                // або номер телефону
                if (key === "telegram") {
                    if (
                        value.startsWith("@")
                    ) {
                        result[key] = value;
                        return result;
                    }

                    if (
                        /^(https?:\/\/)?(t\.me|telegram\.me)\//i.test(
                            value
                        )
                    ) {
                        result[key] = value;
                        return result;
                    }

                    result[key] =
                        normalizeContact(value);

                    return result;
                }

                // Instagram та Facebook
                result[key] = value;

                return result;
            },
            {}
        );
    };
    const validateForm = () => {
        const newErrors = {};

        const authorName =
            form.authorName.trim();

        const contact =
            form.contact.trim();

        const title =
            form.title.trim();

        const street =
            form.street.trim();

        const comment =
            form.comment.trim();

        if (!authorName) {
            newErrors.authorName =
                "Вкажіть ім’я автора.";
        } else if (
            authorName.length < 2
        ) {
            newErrors.authorName =
                "Ім’я повинно містити щонайменше 2 символи.";
        } else if (
            authorName.length > 80
        ) {
            newErrors.authorName =
                "Ім’я не може перевищувати 80 символів.";
        }

        if (!contact) {
            newErrors.contact =
                "Вкажіть контакт.";
        } else if (
            !emailRegex.test(contact) &&
            !phoneRegex.test(contact)
        ) {
            newErrors.contact =
                "Введіть коректну пошту або номер телефону.";
        }

        if (!title) {
            newErrors.title =
                "Вкажіть назву оголошення.";
        } else if (
            title.length < 5
        ) {
            newErrors.title =
                "Назва повинна містити щонайменше 5 символів.";
        } else if (
            title.length > 120
        ) {
            newErrors.title =
                "Назва не може перевищувати 120 символів.";
        }

        if (!form.type) {
            newErrors.type =
                "Оберіть тип оголошення.";
        } else if (
            !LISTING_TYPES.includes(
                form.type
            )
        ) {
            newErrors.type =
                "Оберіть коректний тип оголошення.";
        }

        if (!form.city?.name) {
            newErrors.city =
                "Оберіть місто.";
        }

        if (street.length > 120) {
            newErrors.street =
                "Назва вулиці не може перевищувати 120 символів.";
        }

        if (comment.length > 1500) {
            newErrors.comment =
                "Коментар не може перевищувати 1500 символів.";
        }
        const enabledAdditionalContacts =
            Object.values(
                form.additionalContacts
            ).filter(
                (contact) => contact.enabled
            );

        const hasEmptyAdditionalContact =
            enabledAdditionalContacts.some(
                (contact) =>
                    !contact.value.trim()
            );

        if (hasEmptyAdditionalContact) {
            newErrors.additionalContacts =
                "Заповніть вибрані способи зв’язку або вимкніть їх.";
        }

        const filledLinks = form.additionalLinks
            .map((link) => link.trim())
            .filter(Boolean);

        const parsedLinks = filledLinks.map(
            parseAdditionalLink
        );

        if (form.additionalLinks.length > MAX_ADDITIONAL_LINKS) {
            newErrors.additionalLinks =
                "Можна додати не більше 5 посилань.";
        } else if (
            parsedLinks.some(
                (link) => !link || link.url.length > 500
            )
        ) {
            newErrors.additionalLinks =
                "Перевірте правильність додаткових посилань.";
        } else if (
            new Set(
                parsedLinks.map((link) => link.url)
            ).size !== parsedLinks.length
        ) {
            newErrors.additionalLinks =
                "Однакові посилання не можна додавати двічі.";
        }

        setErrors(newErrors);

        return (
            Object.keys(newErrors).length ===
            0
        );
    };

    const handleSubmit = async (
        event
    ) => {
        event.preventDefault();

        if (submitting) {
            return;
        }

        if (!validateForm()) {
            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "warning",
                title: "Перевірте форму",
                text: "Заповніть обов’язкові поля правильно.",
                confirmButtonText: "Добре",
                confirmButtonColor:
                    "#2563eb",
            });

            return;
        }

        setSubmitting(true);

        try {
            /*
             * Фото, які вже були
             * завантажені в Cloudinary.
             */
            const existingImages =
                images
                    .filter(
                        (image) =>
                            image.isExisting &&
                            image.imageUrl
                    )
                    .map((image) => ({
                        imageUrl:
                            image.imageUrl,

                        imagePublicId:
                            image.imagePublicId ||
                            null,
                    }));

            /*
             * Нові фотографії.
             */
            const newImages =
                images.filter(
                    (image) =>
                        !image.isExisting &&
                        image.file
                );

            let uploadedNewImages = [];

            if (newImages.length > 0) {
                uploadedNewImages =
                    await Promise.all(
                        newImages.map(
                            (image) =>
                                uploadToCloudinary(
                                    image.file
                                )
                        )
                    );
            }

            const finalImages = [
                ...existingImages,
                ...uploadedNewImages,
            ];

            const listingRef = doc(
                db,
                "listings",
                listing.id
            );

            /*
             * Оновлюємо ТІЛЬКИ
             * дані оголошення.
             *
             * status
             * createdAt
             * approvedAt
             * expiresAt
             * views
             *
             * НЕ змінюємо.
             */
            const additionalContacts =
                getCleanAdditionalContacts();
            const changes = [];
            const additionalLinks = form.additionalLinks
                .filter((link) => link.trim())
                .map((link) => parseAdditionalLink(link).url);
            const newAuthorName =
                form.authorName.trim();

            const newContact =
                form.contact.trim();

            const newTitle =
                form.title.trim();

            const newStreet =
                form.street.trim();

            const newComment =
                form.comment.trim();
            // Створюємо актуальний пошуковий індекс
            // на основі відредагованих даних.
            const searchTokens = buildListingSearchTokens({
                authorName: newAuthorName,
                title: newTitle,
                type: form.type,
                city: getCleanCity(form.city),
                street: newStreet,
                comment: newComment,
            });
            // Чи публікуємо оголошення зараз?
            const publishingNow =
                publishImmediately &&
                listing.status !== "approved";

            // Чи повертаємо опубліковане оголошення
            // назад на модерацію?
            const movingToModeration =
                !publishImmediately &&
                listing.status === "approved";

            // Визначаємо кінцевий статус.
            const nextStatus = publishingNow
                ? "approved"
                : movingToModeration
                    ? "pending"
                    : listing.status;

            // Формуємо зміни публікації.
            let publicationUpdates = {};

            if (publishingNow) {
                const expiresAt = new Date(
                    Date.now() +
                    LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000
                );

                publicationUpdates = {
                    status: "approved",
                    approvedAt: serverTimestamp(),
                    expiresAt: Timestamp.fromDate(expiresAt),
                    "moderation.reviewedBy": "admin",
                    "moderation.reviewedAt": serverTimestamp(),
                    "moderation.rejectionReason": null,
                };

                changes.push("оголошення опубліковано");
            }

            if (movingToModeration) {
                publicationUpdates = {
                    status: "pending",
                    approvedAt: null,
                    expiresAt: null,
                    "moderation.reviewedBy": null,
                    "moderation.reviewedAt": null,
                    "moderation.rejectionReason": null,
                };

                changes.push(
                    "оголошення перенесено на модерацію"
                );
            }
            if (
                newAuthorName !==
                (listing.authorName || "")
            ) {
                changes.push(
                    `ім’я автора: «${listing.authorName || "—"}» → «${newAuthorName}»`
                );
            }


            if (
                newContact !==
                (
                    listing.contactOriginal ||
                    listing.contact ||
                    ""
                )
            ) {
                changes.push(
                    "змінено основний контакт"
                );
            }


            if (
                newTitle !==
                (listing.title || "")
            ) {
                changes.push(
                    `назва: «${listing.title || "—"}» → «${newTitle}»`
                );
            }


            if (
                form.type !==
                (listing.type || "")
            ) {
                changes.push(
                    `тип: «${listing.type || "—"}» → «${form.type}»`
                );
            }


            if (
                form.city?.name !==
                listing.city?.name
            ) {
                changes.push(
                    `населений пункт: «${listing.city?.name || "—"}» → «${form.city?.name || "—"}»`
                );
            }


            if (
                newStreet !==
                (listing.street || "")
            ) {
                changes.push(
                    `вулиця: «${listing.street || "—"}» → «${newStreet || "—"}»`
                );
            }


            if (
                newComment !==
                (listing.comment || "")
            ) {
                changes.push(
                    "змінено опис оголошення"
                );
            }


            const oldImagesCount =
                Array.isArray(listing.images)
                    ? listing.images.length
                    : 0;

            if (
                finalImages.length !==
                oldImagesCount
            ) {
                changes.push(
                    `кількість фото: ${oldImagesCount} → ${finalImages.length}`
                );
            }
            await updateDoc(
                listingRef,
                {
                    authorName:
                        form.authorName.trim(),

                    normalizedAuthorName:
                        normalizeName(
                            form.authorName
                        ),

                    contact:
                        normalizeContact(
                            form.contact
                        ),
                    hidePhone,
                    contactOriginal:
                        form.contact.trim(),

                    additionalContacts:
                        Object.keys(
                            additionalContacts
                        ).length > 0
                            ? additionalContacts
                            : deleteField(),
                    additionalLinks:
                        additionalLinks.length > 0
                            ? additionalLinks
                            : deleteField(),
                    title:
                        form.title.trim(),

                    type:
                        form.type,

                    city:
                        getCleanCity(
                            form.city
                        ),

                    street:
                        form.street.trim(),

                    comment:
                        form.comment.trim(),
                    // Оновлюємо пошукові токени,
                    // якщо після збереження оголошення опубліковане.
                    ...(nextStatus === "approved"
                        ? { searchTokens }
                        : {}),

                    images: finalImages,

                    // Оновлюємо статус і дати лише за потреби.
                    ...publicationUpdates,

                    updatedAt: serverTimestamp(),
                }
            );

            // Очищення кешу власних оголошень

            try {
                const uid =
                    listing.author?.uid ||
                    listing.partnerUid;

                if (uid) {
                    localStorage.removeItem(
                        `rboard:user-listings:v1:${uid}`
                    );
                }
            } catch {
                // localStorage може бути недоступним
            }

            // Очищення публічного кешу

            if (nextStatus === "approved") {
                invalidateHomeListingsCache();
            } else {
                invalidateHomeListingCache(listing.id);
            }

            // Надсилаємо сповіщення лише тоді,
            // коли оголошення опубліковане
            // і адміністратор увімкнув Telegram.
            if (nextStatus === "approved" && notifyTelegram) {
                notifyUsersAboutListing(listing.id);
            }
            /*
             * Звільняємо blob URL
             * нових локальних фото.
             */
            images.forEach((image) => {
                if (
                    !image.isExisting &&
                    image.previewUrl
                ) {
                    URL.revokeObjectURL(
                        image.previewUrl
                    );
                }
            });
            await createAdminLog({
                action:
                    ADMIN_LOG_ACTIONS.LISTING_UPDATED,

                category:
                    "listings",

                title:
                    "Відредаговано оголошення",

                description:
                    changes.length > 0
                        ? `«${newTitle}». Зміни: ${changes.join("; ")}.`
                        : `«${newTitle}». Дані збережено без помітних змін.`,

                targetId:
                    listing.id,

                targetName:
                    newTitle,
            });
            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "success",
                title: "Зміни збережено",
                text: "Оголошення успішно оновлено.",
                confirmButtonText:
                    "До оголошень",
                confirmButtonColor:
                    "#2563eb",
                timer: 1800,
                timerProgressBar: true,
            });

            if (
                typeof onSuccess ===
                "function"
            ) {
                onSuccess();
            }
        } catch (error) {
            console.error(
                "Помилка редагування оголошення адміністратором:",
                error
            );

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "error",
                title:
                    "Не вдалося зберегти зміни",
                text:
                    "Перевірте з’єднання та права доступу Firestore.",
                confirmButtonText:
                    "Закрити",
                confirmButtonColor:
                    "#2563eb",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass = (
        fieldName
    ) => {
        return `w-full rounded-xl border bg-input px-4 py-3 text-sm text-primary outline-none transition placeholder:text-placeholder focus:ring-4 ${errors[fieldName]
            ? "border-danger/60 focus:border-danger focus:ring-danger/15"
            : "border-border focus:border-accent focus:ring-accent/20"
            }`;
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6"
            noValidate
        >
            {/* Автор + контакт */}
            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="authorName"
                        className="mb-2 block text-sm font-semibold text-secondary"
                    >
                        Ім’я автора{" "}
                        <span className="text-danger">
                            *
                        </span>
                    </label>

                    <input
                        id="authorName"
                        name="authorName"
                        type="text"
                        value={
                            form.authorName
                        }
                        onChange={
                            handleChange
                        }
                        placeholder="Наприклад: Іван"
                        maxLength={80}
                        className={inputClass(
                            "authorName"
                        )}
                    />

                    {errors.authorName && (
                        <p className="mt-1.5 text-sm text-danger">
                            {
                                errors.authorName
                            }
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="contact"
                        className="mb-2 block text-sm font-semibold text-secondary"
                    >
                        Контакт{" "}
                        <span className="text-danger">
                            *
                        </span>
                    </label>

                    <input
                        id="contact"
                        name="contact"
                        type="text"
                        value={form.contact}
                        onChange={
                            handleChange
                        }
                        placeholder="+380... або email@example.com"
                        maxLength={120}
                        className={inputClass(
                            "contact"
                        )}
                    />

                    {errors.contact && (
                        <p className="mt-1.5 text-sm text-danger">
                            {errors.contact}
                        </p>
                    )}
                </div>
            </div>

            {/* Назва */}
            <div>
                <label
                    htmlFor="title"
                    className="mb-2 block text-sm font-semibold text-secondary"
                >
                    Назва оголошення{" "}
                    <span className="text-danger">
                        *
                    </span>
                </label>

                <input
                    id="title"
                    name="title"
                    type="text"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Назва оголошення"
                    maxLength={120}
                    className={inputClass(
                        "title"
                    )}
                />

                <div className="mt-1.5 flex items-start justify-between gap-4">
                    <div>
                        {errors.title && (
                            <p className="text-sm text-danger">
                                {
                                    errors.title
                                }
                            </p>
                        )}
                    </div>

                    <span className="shrink-0 text-xs text-tertiary">
                        {form.title.length}
                        /120
                    </span>
                </div>
            </div>

            {/* Тип */}
            <div>
                <label
                    htmlFor="type"
                    className="mb-2 block text-sm font-semibold text-secondary"
                >
                    Тип оголошення{" "}
                    <span className="text-danger">
                        *
                    </span>
                </label>

                <select
                    id="type"
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className={inputClass(
                        "type"
                    )}
                >
                    <option value="">
                        Оберіть тип
                    </option>

                    {LISTING_TYPES.map(
                        (type) => (
                            <option
                                key={type}
                                value={type}
                            >
                                {type}
                            </option>
                        )
                    )}
                </select>

                {errors.type && (
                    <p className="mt-1.5 text-sm text-danger">
                        {errors.type}
                    </p>
                )}
            </div>

            {/* Населений пункт */}
            <CityAutocomplete
                value={form.city}
                onChange={
                    handleCityChange
                }
                error={errors.city}
            />

            {/* Вулиця */}
            <div>
                <label
                    htmlFor="street"
                    className="mb-2 block text-sm font-semibold text-secondary"
                >
                    Вулиця{" "}
                    <span className="font-normal text-tertiary">
                        — необов’язково
                    </span>
                </label>

                <input
                    id="street"
                    name="street"
                    type="text"
                    value={form.street}
                    onChange={handleChange}
                    placeholder="Наприклад: вул. Шевченка"
                    maxLength={120}
                    className={inputClass(
                        "street"
                    )}
                />

                {errors.street && (
                    <p className="mt-1.5 text-sm text-danger">
                        {errors.street}
                    </p>
                )}
            </div>
            {/* Додаткові контакти */}
            <div>
                <ListingContacts
                    value={form.additionalContacts}
                    onChange={handleAdditionalContactsChange}
                    hidePhone={hidePhone}
                    onHidePhoneChange={(event) =>
                        setHidePhone(event.target.checked)
                    }
                    disabled={submitting}
                />

                {errors.additionalContacts && (
                    <p className="mt-2 text-sm font-medium text-danger">
                        {errors.additionalContacts}
                    </p>
                )}
            </div>

            {/* Додаткові посилання */}
            <ListingAdditionalLinks
                value={form.additionalLinks}
                onChange={handleAdditionalLinksChange}
                disabled={submitting}
                error={errors.additionalLinks}
            />
            {/* Фотографії */}
            <ListingImageUploader
                images={images}
                onChange={setImages}
                disabled={submitting}
            />

            {/* Опис */}
            <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                    <label
                        htmlFor="comment"
                        className="text-sm font-semibold text-secondary"
                    >
                        Опис{" "}
                        <span className="font-normal text-tertiary">
                            — необов’язково
                        </span>
                    </label>

                    <span className="text-xs text-tertiary">
                        {
                            form.comment
                                .length
                        }
                        /1500
                    </span>
                </div>

                <textarea
                    id="comment"
                    name="comment"
                    value={form.comment}
                    onChange={handleChange}
                    placeholder="Опис оголошення"
                    rows={6}
                    maxLength={1500}
                    className={`${inputClass(
                        "comment"
                    )} min-h-36 resize-y`}
                />

                {errors.comment && (
                    <p className="mt-1.5 text-sm text-danger">
                        {errors.comment}
                    </p>
                )}
            </div>

            {/* Налаштування публікації */}
            <div className="space-y-4 rounded-2xl border border-accent-border bg-accent-soft p-4 sm:p-5">

                <div>
                    <h3 className="text-sm font-bold text-blue-900 dark:text-accent">
                        Налаштування публікації
                    </h3>

                    <p className="mt-1 text-xs text-accent">
                        Оберіть, чи потрібно опублікувати
                        оголошення після збереження.
                    </p>
                </div>

                {/* Публікація */}
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-accent-border bg-surface p-4">
                    <input
                        type="checkbox"
                        checked={publishImmediately}
                        disabled={submitting}
                        onChange={(event) => {
                            const checked = event.target.checked;

                            setPublishImmediately(checked);

                            if (!checked) {
                                setNotifyTelegram(false);
                            }
                        }}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
                    />

                    <span className="flex-1">
                        <span className="block text-sm font-bold text-primary">
                            Опублікувати одразу
                        </span>

                        <span className="mt-1 block text-xs leading-5 text-tertiary">
                            Якщо вимкнути для опублікованого
                            оголошення, воно перейде на модерацію.
                        </span>
                    </span>
                </label>

                {/* Telegram */}
                {publishImmediately && (
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-accent-border bg-surface p-4">
                        <input
                            type="checkbox"
                            checked={notifyTelegram}
                            disabled={submitting}
                            onChange={(event) =>
                                setNotifyTelegram(event.target.checked)
                            }
                            className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
                        />

                        <span className="flex-1">
                            <span className="block text-sm font-bold text-primary">
                                Надіслати сповіщення в Telegram
                            </span>

                            <span className="mt-1 block text-xs leading-5 text-tertiary">
                                Повідомити підписників бота
                                про це оголошення.
                            </span>
                        </span>
                    </label>
                )}

                {/* Пояснення */}
                <p className="text-xs leading-5 text-blue-800 dark:text-accent">
                    {publishImmediately
                        ? listing.status === "approved"
                            ? "Оголошення залишиться опублікованим. Поточний термін дії не зміниться."
                            : "Оголошення буде опубліковано на 7 днів після збереження."
                        : ["expired", "cancelled"].includes(listing.status)
                            ? "Поточний статус збережеться. Для публікації увімкніть відповідну галочку."
                            : "Оголошення матиме статус «На перевірці»."
                    }
                </p>
            </div>

            {/* Кнопки */}
            <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                        if (
                            typeof onSuccess ===
                            "function"
                        ) {
                            onSuccess();
                        }
                    }}
                    className="rounded-xl border border-border-strong bg-surface px-6 py-3 text-sm font-bold text-secondary transition hover:border-accent hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Скасувати
                </button>

                <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center rounded-xl bg-brand px-6 py-3 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? (
                        <>
                            <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Збереження...
                        </>
                    ) : (
                        "Зберегти зміни"
                    )}
                </button>
            </div>
        </form>
    );
};

export default AdminEditListingForm;