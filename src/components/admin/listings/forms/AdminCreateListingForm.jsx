import { useState } from "react";
import Swal from "sweetalert2";

import {
    addDoc,
    collection,
    serverTimestamp,
    Timestamp,
} from "firebase/firestore";
import {
    createAdminLog,
    ADMIN_LOG_ACTIONS,
} from "../../../../utils/admin/adminLogger";
import { db } from "../../../../firebase";
import {
    invalidateHomeListingsCache,
} from "../../../../utils/cache/homeListingsCache";
import ListingContacts from "../../../listings/details/ListingContacts";
import ListingAdditionalLinks from "../../../listings/forms/ListingAdditionalLinks";

import {
    MAX_ADDITIONAL_LINKS,
    parseAdditionalLink,
} from "../../../../utils/listings/additionalLinks";
import CityAutocomplete from "../../../listings/forms/CityAutocomplete";
import ListingImageUploader from "../../../listings/media/ListingImageUploader";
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

const initialForm = {
    authorName: "",
    contact: "",
    title: "",
    type: "",
    city: null,
    street: "",
    comment: "",
    additionalLinks: [],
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

const notifyUsersAboutListing = async (
    listingId
) => {
    try {
        const response = await fetch(
            "/.netlify/functions/notify-users",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json",
                },

                body: JSON.stringify({
                    listingId,
                }),
            }
        );

        if (!response.ok) {
            console.error(
                "Не вдалося надіслати Telegram-сповіщення користувачам"
            );
        }
    } catch (error) {
        console.error(
            "Помилка Telegram-сповіщення:",
            error
        );
    }
};


const AdminCreateListingForm = ({
    onSuccess,
}) => {
    const [form, setForm] =
        useState(initialForm);

    const [images, setImages] =
        useState([]);

    const [errors, setErrors] =
        useState({});

    const [submitting, setSubmitting] =
        useState(false);
    const [publishImmediately, setPublishImmediately] =
        useState(true);

    const [notifyTelegram, setNotifyTelegram] =
        useState(true);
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
    const [hidePhone, setHidePhone] = useState(false);

    const [additionalContacts, setAdditionalContacts] = useState({
        instagram: {
            enabled: false,
            value: "",
        },
        telegram: {
            enabled: false,
            value: "",
        },
        viber: {
            enabled: false,
            value: "",
        },
        whatsapp: {
            enabled: false,
            value: "",
        },
        facebook: {
            enabled: false,
            value: "",
        },
        tiktok: {
            enabled: false,
            value: "",
        },
    });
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
                "Оберіть населений пункт.";
        }

        if (street.length > 120) {
            newErrors.street =
                "Назва вулиці не може перевищувати 120 символів.";
        }

        if (comment.length > 1500) {
            newErrors.comment =
                "Опис не може перевищувати 1500 символів.";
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
    const cleanAdditionalContacts = Object.fromEntries(
        Object.entries(additionalContacts)
            .filter(
                ([, contact]) =>
                    contact.enabled &&
                    contact.value.trim()
            )
            .map(([key, contact]) => [
                key,
                contact.value.trim(),
            ])
    );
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
             * 1. Завантажуємо фотографії
             */
            let uploadedImages = [];

            if (images.length > 0) {
                uploadedImages =
                    await Promise.all(
                        images.map(
                            (image) =>
                                uploadToCloudinary(
                                    image.file
                                )
                        )
                    );
            }

            /*
             * 2. Адміністратор одразу
             * публікує оголошення.
             */
            const now = new Date();

            const expiresAt = publishImmediately
                ? new Date(
                    now.getTime() +
                    LISTING_LIFETIME_DAYS * 24 * 60 * 60 * 1000
                )
                : null;

            const searchTokens = buildListingSearchTokens({
                authorName: form.authorName.trim(),
                title: form.title.trim(),
                type: form.type,
                city: getCleanCity(form.city),
                street: form.street.trim(),
                comment: form.comment.trim(),
            });
            const additionalLinks = form.additionalLinks
                .filter((link) => link.trim())
                .map((link) => parseAdditionalLink(link).url);
            /*
             * 3. Створюємо документ.
             */
            const createdListingRef =
                await addDoc(
                    collection(
                        db,
                        "listings"
                    ),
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

                        contactOriginal:
                            form.contact.trim(),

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

                        images:
                            uploadedImages,
                        status: publishImmediately
                            ? "approved"
                            : "pending",

                        listingKind: "standard",

                        searchTokens,
                        views: 0,

                        /*
                         * Це оголошення створив
                         * адміністратор, а не
                         * звичайний користувач.
                         */
                        author: {
                            isAuthenticated:
                                false,

                            uid: null,

                            login: null,

                            phone: null,

                            label:
                                "Створено адміністратором",
                        },

                        moderation: {
                            reviewedBy: publishImmediately ? "admin" : null,
                            reviewedAt: publishImmediately
                                ? serverTimestamp()
                                : null,
                            rejectionReason: null,
                        },

                        createdAt:
                            serverTimestamp(),

                        updatedAt:
                            serverTimestamp(),

                        approvedAt: publishImmediately
                            ? serverTimestamp()
                            : null,

                        expiresAt: publishImmediately
                            ? Timestamp.fromDate(expiresAt)
                            : null,

                        createdByAdmin:
                            true,
                        additionalContacts:
                            cleanAdditionalContacts,
                        ...(additionalLinks.length > 0 && {
                            additionalLinks,
                        }),

                        hidePhone,
                    }
                );

            /*
* Надсилаємо Telegram-сповіщення
* користувачам про нове оголошення.
*
* Не використовуємо await, щоб
* адміністратор не чекав завершення
* всієї Telegram-розсилки.
*/
            // Очищення кешу при миттєвій публікації

            if (publishImmediately) {
                invalidateHomeListingsCache();
            }
            if (publishImmediately && notifyTelegram) {
                notifyUsersAboutListing(createdListingRef.id);
            }


            await createAdminLog({
                action:
                    ADMIN_LOG_ACTIONS.LISTING_CREATED,

                category:
                    "listings",

                title:
                    "Створено оголошення",

                description:
                    `Адміністратор створив та одразу опублікував ` +
                    `оголошення «${form.title.trim()}» ` +
                    `у категорії «${form.type}» ` +
                    `для населеного пункту «${form.city?.name || "—"}».`,

                targetId:
                    createdListingRef.id,

                targetName:
                    form.title.trim(),
            });
            /*
             * 4. Прибираємо локальні
             * preview URL.
             */
            images.forEach((image) => {
                if (
                    image.previewUrl
                ) {
                    URL.revokeObjectURL(
                        image.previewUrl
                    );
                }
            });

            /*
             * 5. Очищаємо форму.
             */
            setForm(initialForm);
            setImages([]);
            setErrors({});
            setPublishImmediately(true);
            setNotifyTelegram(true);
            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "success",
                title: publishImmediately
                    ? "Оголошення опубліковано"
                    : "Оголошення збережено",
                text: publishImmediately
                    ? "Оголошення створено та опубліковано на 7 днів."
                    : "Оголошення збережено зі статусом «На перевірці». Його можна опублікувати пізніше.",
                confirmButtonText:
                    "До оголошень",
                confirmButtonColor:
                    "#2563eb",
            });

            if (
                typeof onSuccess ===
                "function"
            ) {
                onSuccess();
            }
        } catch (error) {
            console.error(
                "Помилка створення оголошення адміністратором:",
                error
            );

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "error",
                title:
                    "Не вдалося створити оголошення",
                text:
                    error?.message ||
                    "Спробуйте ще раз.",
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
            {/* ========================= */}
            {/* АВТОР + КОНТАКТ */}
            {/* ========================= */}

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
                            {
                                errors.contact
                            }
                        </p>
                    )}
                </div>
            </div>

            {/* ========================= */}
            {/* НАЗВА */}
            {/* ========================= */}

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
                    placeholder="Наприклад: Продам велосипед"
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

            {/* ========================= */}
            {/* ТИП */}
            {/* ========================= */}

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

            {/* ========================= */}
            {/* МІСТО */}
            {/* ========================= */}

            <CityAutocomplete
                value={form.city}
                onChange={
                    handleCityChange
                }
                error={errors.city}
            />

            {/* ========================= */}
            {/* ВУЛИЦЯ */}
            {/* ========================= */}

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
            <ListingContacts
                value={additionalContacts}
                onChange={setAdditionalContacts}
                hidePhone={hidePhone}
                onHidePhoneChange={(event) =>
                    setHidePhone(event.target.checked)
                }
                disabled={submitting}
            />
            {/* Додаткові посилання */}
            <ListingAdditionalLinks
                value={form.additionalLinks}
                onChange={handleAdditionalLinksChange}
                disabled={submitting}
                error={errors.additionalLinks}
            />
            {/* ========================= */}
            {/* ФОТО */}
            {/* ========================= */}

            <ListingImageUploader
                images={images}
                onChange={setImages}
                disabled={submitting}
            />

            {/* ========================= */}
            {/* ОПИС */}
            {/* ========================= */}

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
                    placeholder="Детально опишіть оголошення"
                    rows={6}
                    maxLength={1500}
                    className={`${inputClass(
                        "comment"
                    )} min-h-36 resize-y`}
                />

                {errors.comment && (
                    <p className="mt-1.5 text-sm text-danger">
                        {
                            errors.comment
                        }
                    </p>
                )}
            </div>

            {/* ========================= */}
            {/* ІНФОРМАЦІЯ */}
            {/* ========================= */}

            <div className="rounded-2xl border border-accent-border bg-accent-soft p-4 space-y-4">

                <h3 className="text-sm font-bold text-blue-900 dark:text-accent">
                    Налаштування публікації
                </h3>

                <label className="flex items-start gap-3 rounded-xl bg-surface p-4">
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
                        className="mt-1 h-4 w-4 accent-brand"
                    />

                    <span>
                        <span className="block text-sm font-bold text-primary">
                            Опублікувати одразу
                        </span>
                        <span className="text-xs text-tertiary">
                            Якщо вимкнути, оголошення залишиться
                            на модерації.
                        </span>
                    </span>
                </label>

                {publishImmediately && (
                    <label className="flex items-start gap-3 rounded-xl bg-surface p-4">
                        <input
                            type="checkbox"
                            checked={notifyTelegram}
                            disabled={submitting}
                            onChange={(event) =>
                                setNotifyTelegram(event.target.checked)
                            }
                            className="mt-1 h-4 w-4 accent-brand"
                        />

                        <span>
                            <span className="block text-sm font-bold text-primary">
                                Сповістити користувачів у Telegram
                            </span>
                            <span className="text-xs text-tertiary">
                                Надіслати сповіщення підписникам бота.
                            </span>
                        </span>
                    </label>
                )}

                <p className="text-xs text-blue-800 dark:text-accent">
                    {publishImmediately
                        ? "Оголошення буде опубліковано на 7 днів."
                        : "Оголошення очікуватиме на модерацію."}
                </p>
            </div>

            {/* ========================= */}
            {/* SUBMIT */}
            {/* ========================= */}

            <div className="flex justify-end border-t border-border pt-6">
                <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-w-[190px] items-center justify-center rounded-xl bg-brand px-6 py-3 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? (
                        publishImmediately
                            ? "Публікація..."
                            : "Збереження..."
                    ) : (
                        publishImmediately
                            ? "Опублікувати оголошення"
                            : "Зберегти на модерацію"
                    )}
                </button>
            </div>
        </form>
    );
};

export default AdminCreateListingForm;