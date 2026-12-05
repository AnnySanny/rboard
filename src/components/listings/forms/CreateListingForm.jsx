import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useContest } from "../../../context/ContestContext";
import {
    collection,
    doc,
    runTransaction,
    serverTimestamp,
    getDoc,
} from "firebase/firestore";
import {
    onAuthStateChanged,
} from "firebase/auth";
import {
    auth,
    db,
} from "../../../firebase";
import {
    isValidGuestContact,
    normalizeContactValue,
} from "../../../utils/listings/contactUtils";
import CityAutocomplete from "../forms/CityAutocomplete";
import ListingImageUploader from "../media//ListingImageUploader";
import ListingContacts from "../details/ListingContacts";
import ListingAdditionalLinks from "../forms/ListingAdditionalLinks";
import useFormValidation from "../../../hooks/useFormValidation";

import {
    validateListingForm,
} from "../../../utils/validation/listingValidation";

import FormField from "../../ui/forms/FormField";

import FieldError from "../../ui/forms/FieldError";
import {
    parseAdditionalLink,
} from "../../../utils/listings/additionalLinks";
import GuestContactInput from "../forms/GuestContactInput";
import ListingQualityProgress from "../forms/ListingQualityProgress";
const MAX_GUEST_LISTINGS = 3;
const LIMIT_PERIOD_DAYS = 7;
const CLOUDINARY_CLOUD_NAME =
    "djjhf64uc";

const CLOUDINARY_UPLOAD_PRESET =
    "user_photos";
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
        console.error(
            "Помилка Cloudinary:",
            data
        );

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
const initialAdditionalContacts = {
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
};
const initialForm = {
    authorName: "",
    contact: "",
    title: "",
    type: "",
    city: null,
    street: "",
    comment: "",
    additionalContacts: initialAdditionalContacts,
    additionalLinks: [],
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const phoneRegex = /^\+?[0-9\s\-()]{9,20}$/;

const normalizeName = (name) => {
    return name
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
};

const normalizeContact = (contact) => {
    const normalizedValue = contact.trim().toLowerCase();

    if (emailRegex.test(normalizedValue)) {
        return normalizedValue;
    }

    let phone = normalizedValue.replace(/\D/g, "");

    if (phone.startsWith("380")) {
        phone = `+${phone}`;
    } else if (phone.startsWith("0")) {
        phone = `+38${phone}`;
    } else if (phone.length > 0) {
        phone = `+${phone}`;
    }

    return phone;
};

const createGuestLimitId = (name, contact) => {
    const normalizedName = normalizeName(name);
    const normalizedContact =
        normalizeContactValue(contact);

    const rawValue = `${normalizedName}_${normalizedContact}`;

    return encodeURIComponent(rawValue)
        .replaceAll("%", "_")
        .replaceAll(".", "_")
        .replaceAll("/", "_")
        .slice(0, 500);
};

const formatRemainingTime = (milliseconds) => {
    const totalMinutes = Math.max(
        1,
        Math.ceil(milliseconds / (1000 * 60))
    );

    const days = Math.floor(totalMinutes / (24 * 60));

    const hours = Math.floor(
        (totalMinutes % (24 * 60)) / 60
    );

    const minutes = totalMinutes % 60;

    const parts = [];

    if (days > 0) {
        parts.push(`${days} дн.`);
    }

    if (hours > 0) {
        parts.push(`${hours} год.`);
    }

    if (minutes > 0 || parts.length === 0) {
        parts.push(`${minutes} хв.`);
    }

    return parts.join(" ");
};

const getCleanCity = (city) => {
    return {
        id: city?.id ?? null,
        name: city?.name?.trim() || "",
        region: city?.region?.trim() || "",
        district: city?.district?.trim() || "",
        latitude: city?.latitude ?? null,
        longitude: city?.longitude ?? null,
    };
};

export default function CreateListingForm({
    onSuccess,
    onOpenRegister,
}) {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const [form, setForm] = useState(initialForm);
    const {
        formRef,
        errors,
        validate,
        clearError,
        resetErrors,
        inputClass: validationInputClass,
        getFieldProps,
        errorId,
    } = useFormValidation();



    const [submitting, setSubmitting] = useState(false);
    const [images, setImages] = useState([]);
    const [currentUser, setCurrentUser] =
        useState(null);

    const [userProfile, setUserProfile] =
        useState(null);

    const [authLoading, setAuthLoading] =
        useState(true);
    const [hidePhone, setHidePhone] = useState(false);

    const isAuthenticated =
        Boolean(currentUser);

    const showCommentItem =
        isAuthenticated &&
        canCollectBoots &&
        form.comment.trim().length >= 10 &&
        !hasFound("p4v8n6k2m9");

    useEffect(() => {
        let isActive = true;

        const unsubscribe =
            onAuthStateChanged(
                auth,
                async (firebaseUser) => {
                    if (!isActive) {
                        return;
                    }

                    setCurrentUser(
                        firebaseUser
                    );

                    /*
                     * ГІСТЬ.
                     *
                     * Це нормальний сценарій.
                     * Форму НЕ блокуємо.
                     */
                    if (!firebaseUser) {
                        setUserProfile(null);
                        setAuthLoading(false);

                        return;
                    }

                    /*
                     * АВТОРИЗОВАНИЙ КОРИСТУВАЧ.
                     *
                     * Завантажуємо його профіль
                     * users/{Firebase UID}.
                     */
                    try {
                        const userRef = doc(
                            db,
                            "users",
                            firebaseUser.uid
                        );

                        const userSnapshot =
                            await getDoc(
                                userRef
                            );

                        if (
                            !isActive
                        ) {
                            return;
                        }

                        if (
                            !userSnapshot.exists()
                        ) {
                            setUserProfile(null);
                            setAuthLoading(false);

                            return;
                        }

                        const userData =
                            userSnapshot.data();
                        const profile = {
                            uid:
                                firebaseUser.uid,

                            login:
                                userData.login ||
                                "",

                            phone:
                                userData.phone ||
                                "",
                        };

                        setUserProfile(
                            profile
                        );

                        /*
                         * Для зареєстрованого
                         * користувача автоматично
                         * заповнюємо ім'я та телефон.
                         */
                        setForm(
                            (previousForm) => ({
                                ...previousForm,

                                authorName:
                                    profile.login,

                                contact:
                                    profile.phone,
                            })
                        );
                    } catch (error) {
                        console.error(
                            "Помилка завантаження даних користувача:",
                            error
                        );

                        setUserProfile(
                            null
                        );
                    } finally {
                        if (isActive) {
                            setAuthLoading(
                                false
                            );
                        }
                    }
                }
            );

        return () => {
            isActive = false;
            unsubscribe();
        };
    }, []);

    const handleAdditionalContactsChange = (
        additionalContacts
    ) => {
        setForm((previousForm) => ({
            ...previousForm,
            additionalContacts,
        }));

        clearError("additionalContacts");
    };
    const handleAdditionalLinksChange = (additionalLinks) => {
        setForm((previousForm) => ({
            ...previousForm,
            additionalLinks,
        }));

        clearError("additionalLinks");
    };
    const handleCityChange = (city) => {
        setForm((previousForm) => ({
            ...previousForm,
            city,
        }));

        clearError("city");
    };

    const validateForm = () => {

        const newErrors = validateListingForm(
            form,
            {
                isAuthenticated,
                listingTypes: LISTING_TYPES,
                emailRegex,
                phoneRegex,
            }
        );

        return validate(newErrors);

    };
    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previousForm) => ({
            ...previousForm,
            [name]: value,
        }));

        clearError(name);
    };
    const getCleanAdditionalContacts = () => {
        if (!isAuthenticated) {
            return {};
        }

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

                if (
                    key === "viber" ||
                    key === "whatsapp"
                ) {
                    result[key] =
                        normalizeContact(value);

                    return result;
                }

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

                result[key] = value;

                return result;
            },
            {}
        );
    };
    const createListingData = (
        uploadedImages = []
    ) => {
        const listingData = {
            authorName:
                form.authorName.trim(),
            hidePhone: isAuthenticated ? hidePhone : false,
            normalizedAuthorName:
                normalizeName(
                    form.authorName
                ),

            contact:
                normalizeContactValue(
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

            images: uploadedImages,

            status: "pending",

            views: 0,

            author: {
                isAuthenticated,

                uid:
                    isAuthenticated
                        ? currentUser.uid
                        : null,

                login:
                    isAuthenticated
                        ? userProfile?.login ||
                        form.authorName.trim()
                        : null,

                phone:
                    isAuthenticated
                        ? userProfile?.phone ||
                        normalizeContact(
                            form.contact
                        )
                        : null,

                label:
                    isAuthenticated
                        ? "Авторизований користувач"
                        : "Не авторизований",
            },

            moderation: {
                reviewedBy: null,
                reviewedAt: null,
                rejectionReason: null,
            },

            createdAt:
                serverTimestamp(),

            updatedAt:
                serverTimestamp(),

            approvedAt: null,

            expiresAt: null,
        };

        const additionalContacts =
            getCleanAdditionalContacts();

        if (
            Object.keys(additionalContacts)
                .length > 0
        ) {
            listingData.additionalContacts =
                additionalContacts;
        }
        if (isAuthenticated) {
            const additionalLinks = form.additionalLinks
                .filter((link) => link.trim())
                .map((link) =>
                    parseAdditionalLink(link)?.url
                )
                .filter(Boolean);

            if (additionalLinks.length > 0) {
                listingData.additionalLinks = additionalLinks;
            }
        }
        return listingData;
    };
    const createAuthenticatedListing =
        async (uploadedImages) => {
            const listingRef = doc(
                collection(db, "listings")
            );

            await runTransaction(db, async (transaction) => {
                transaction.set(
                    listingRef,
                    createListingData(
                        uploadedImages
                    )
                );
            });

            return {
                listingId: listingRef.id,
                attemptsLeft: null,
            };
        };

    const createGuestListing = async () => {
        const guestLimitId = createGuestLimitId(
            form.authorName,
            form.contact
        );

        const listingRef = doc(
            collection(db, "listings")
        );

        const limitRef = doc(
            db,
            "guestListingLimits",
            guestLimitId
        );

        const result = await runTransaction(
            db,
            async (transaction) => {
                const limitSnapshot =
                    await transaction.get(limitRef);

                const now = new Date();

                const periodMilliseconds =
                    LIMIT_PERIOD_DAYS *
                    24 *
                    60 *
                    60 *
                    1000;

                let attemptsLeft = MAX_GUEST_LISTINGS;

                let periodStartedAt = now;

                let periodEndsAt = new Date(
                    now.getTime() + periodMilliseconds
                );

                if (limitSnapshot.exists()) {
                    const limitData =
                        limitSnapshot.data();

                    const savedPeriodStartedAt =
                        limitData.periodStartedAt
                            ?.toDate?.();

                    const savedPeriodEndsAt =
                        limitData.periodEndsAt
                            ?.toDate?.();

                    const periodIsActive =
                        savedPeriodEndsAt &&
                        savedPeriodEndsAt.getTime() >
                        now.getTime();

                    if (periodIsActive) {
                        attemptsLeft = Number(
                            limitData.attemptsLeft ?? 0
                        );

                        periodStartedAt =
                            savedPeriodStartedAt || now;

                        periodEndsAt =
                            savedPeriodEndsAt;
                    }
                }

                if (attemptsLeft <= 0) {
                    const remainingMilliseconds =
                        periodEndsAt.getTime() -
                        now.getTime();

                    const limitError = new Error(
                        "GUEST_LIMIT_EXCEEDED"
                    );

                    limitError.code =
                        "GUEST_LIMIT_EXCEEDED";

                    limitError.remainingTime =
                        formatRemainingTime(
                            remainingMilliseconds
                        );

                    throw limitError;
                }

                const newAttemptsLeft =
                    attemptsLeft - 1;

                const listingData = {
                    ...createListingData(),

                    guestLimit: {
                        limitId: guestLimitId,
                        maximumAttempts:
                            MAX_GUEST_LISTINGS,
                        attemptsLeftAfterSubmission:
                            newAttemptsLeft,
                        periodDays:
                            LIMIT_PERIOD_DAYS,
                    },
                };

                transaction.set(
                    listingRef,
                    listingData
                );

                transaction.set(
                    limitRef,
                    {
                        authorName:
                            form.authorName.trim(),

                        normalizedAuthorName:
                            normalizeName(
                                form.authorName
                            ),

                        contact:
                            normalizeContactValue(
                                form.contact
                            ),

                        contactOriginal:
                            form.contact.trim(),

                        attemptsLeft:
                            newAttemptsLeft,

                        maximumAttempts:
                            MAX_GUEST_LISTINGS,

                        periodStartedAt,
                        periodEndsAt,

                        lastSubmissionAt:
                            serverTimestamp(),

                        updatedAt:
                            serverTimestamp(),
                    },
                    {
                        merge: true,
                    }
                );

                return {
                    listingId: listingRef.id,
                    attemptsLeft:
                        newAttemptsLeft,
                };
            }
        );

        return result;
    };

    const saveListing = async () => {
        /*
         * Гість не може додавати фотографії.
         * Тому одразу створюємо гостьове оголошення
         * без звернення до Cloudinary.
         */
        if (!isAuthenticated) {
            return createGuestListing();
        }

        /*
         * Для авторизованого користувача
         * завантажуємо вибрані фотографії
         * тільки зараз — після натискання
         * "Надіслати на перевірку".
         */
        let uploadedImages = [];

        if (images.length > 0) {
            uploadedImages =
                await Promise.all(
                    images.map((image) =>
                        uploadToCloudinary(
                            image.file
                        )
                    )
                );
        }

        /*
         * У Firestore передаємо вже не File,
         * а тільки imageUrl та imagePublicId.
         */
        return createAuthenticatedListing(
            uploadedImages
        );
    };



    const showSuccessAlert = async (
        attemptsLeft
    ) => {
        const attemptsMessage =
            attemptsLeft !== null
                ? `
                    <p style="margin-top: 12px; line-height: 1.6;">
                        У вас залишилося безкоштовних оголошень:
                        <strong>${attemptsLeft}</strong>.
                    </p>
                `
                : "";

        await Swal.fire({
            icon: "success",
            title: "Оголошення на перевірці",
            html: `
                <p style="line-height: 1.6;">
                    Ваше оголошення успішно надіслано
                    на модерацію.
                </p>

                <p style="margin-top: 8px; line-height: 1.6;">
                    Зазвичай перевірка займає до однієї години.
                    Після схвалення оголошення з’явиться
                    на головній сторінці.
                </p>

                ${attemptsMessage}
            `,
            confirmButtonText:
                "Повернутися на головну",
            confirmButtonColor: "#2563eb",
            allowOutsideClick: false,
            allowEscapeKey: false,
        });
    };

    const showLimitAlert = async (
        remainingTime
    ) => {
        await Swal.fire({
            icon: "info",
            title: "Спроби вичерпано",
            html: `
                <p style="line-height: 1.6;">
                    Ви вже використали всі
                    <strong>${MAX_GUEST_LISTINGS}</strong>
                    безкоштовні оголошення.
                </p>

                <p style="margin-top: 10px; line-height: 1.6;">
                    Нові спроби будуть доступні через:
                </p>

                <p style="
                    margin-top: 8px;
                    font-size: 20px;
                    font-weight: 700;
                    color: #2563eb;
                ">
                    ${remainingTime}
                </p>

                <p style="margin-top: 14px; line-height: 1.6;">
                    Ви також можете зареєструватися,
                    щоб керувати своїми оголошеннями
                    та відстежувати їхній статус.
                </p>
            `,
            confirmButtonText: "Зрозуміло",
            confirmButtonColor: "#2563eb",
        });
    };

    const showErrorAlert = async (error) => {
        let message =
            "Під час збереження оголошення сталася помилка. Спробуйте ще раз.";

        if (
            error?.code === "permission-denied" ||
            error?.code ===
            "firestore/permission-denied"
        ) {
            message =
                "Немає дозволу на створення оголошення. Перевірте правила Firestore.";
        }

        if (
            error?.code === "unavailable" ||
            error?.code ===
            "firestore/unavailable"
        ) {
            message =
                "Сервіс тимчасово недоступний. Перевірте інтернет-з’єднання та спробуйте ще раз.";
        }

        await Swal.fire({
            icon: "error",
            title: "Не вдалося надіслати",
            text: message,
            confirmButtonText: "Закрити",
            confirmButtonColor: "#2563eb",
        });
    };
    const notifyAdminAboutListing = async (
        listingId,
        action = "created"
    ) => {
        try {
            const response = await fetch(
                "/.netlify/functions/notify-admin",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify({
                        action,
                        listingId,

                        title:
                            form.title.trim(),

                        author:
                            form.authorName.trim(),

                        isAuthenticated,

                        description:
                            form.comment.trim(),

                        city:
                            form.city?.name || "",

                        type:
                            form.type,
                    }),
                }
            );

            if (!response.ok) {
                console.error(
                    "Не вдалося надіслати Telegram-сповіщення:",
                    response.status
                );
            }
        } catch (error) {
            console.error(
                "Помилка Telegram-сповіщення:",
                error
            );
        }
    };
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const formIsValid = validateForm();

        if (!formIsValid) {
            return;
        }

        setSubmitting(true);
        resetErrors();

        try {
            const result = await saveListing();

            // Очищення кешу власних оголошень

            try {
                if (currentUser?.uid) {
                    localStorage.removeItem(
                        `rboard:user-listings:v1:${currentUser.uid}`
                    );
                }
            } catch {
                // localStorage може бути недоступним
            }

            await notifyAdminAboutListing(
                result.listingId,
                "created"
            );
            images.forEach((image) => {
                if (image.previewUrl) {
                    URL.revokeObjectURL(
                        image.previewUrl
                    );
                }
            });

            setForm(initialForm);
            setImages([]);
            setHidePhone(false);
            await showSuccessAlert(
                result.attemptsLeft
            );

            if (
                typeof onSuccess ===
                "function"
            ) {
                onSuccess();
            }
        } catch (error) {
            console.error(
                "Помилка створення оголошення:",
                error
            );

            if (
                error?.code ===
                "GUEST_LIMIT_EXCEEDED" ||
                error?.message ===
                "GUEST_LIMIT_EXCEEDED"
            ) {
                await showLimitAlert(
                    error.remainingTime ||
                    "деякий час"
                );

                return;
            }

            await showErrorAlert(error);
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass = (fieldName) => {

        return validationInputClass(
            fieldName,
            "w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4"
        );

    };
    const isProgressContactValid = (() => {
        const contact = form.contact.trim();

        if (!contact) return false;

        if (isAuthenticated) {
            return (
                emailRegex.test(contact) ||
                phoneRegex.test(contact)
            );
        }

        return isValidGuestContact(contact);
    })();
    if (authLoading) {
        return (
            <div className="flex min-h-40 items-center justify-center">
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />

                    Завантаження...
                </div>
            </div>
        );
    }
    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-6"
            noValidate
        >
            <ListingQualityProgress
                form={form}
                images={images}
                isAuthenticated={isAuthenticated}
                contactValid={isProgressContactValid}
                onOpenRegister={onOpenRegister}
            />
            {errors.form && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errors.form}
                </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="authorName"
                        className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                        Ваше ім’я{" "}
                        <span className="text-red-500">
                            *
                        </span>
                    </label>

                    <input
                        {...getFieldProps("authorName")}
                        id="authorName"
                        name="authorName"
                        type="text"
                        value={form.authorName}
                        onChange={handleChange}
                        placeholder="Наприклад: Іван"
                        autoComplete="name"
                        maxLength={80}
                        className={inputClass(
                            "authorName"
                        )}
                    />

                    <FieldError
                        error={errors.authorName}
                        id={errorId("authorName")}
                    />
                </div>

                {isAuthenticated ? (
                    <div>
                        <label
                            htmlFor="contact"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Зв’язок із вами{" "}
                            <span className="text-red-500">
                                *
                            </span>
                        </label>

                        <input
                            {...getFieldProps("contact")}
                            id="contact"
                            name="contact"
                            type="text"
                            value={form.contact}
                            onChange={handleChange}
                            placeholder="+380... або email@example.com"
                            autoComplete="email"
                            inputMode="text"
                            maxLength={120}
                            className={inputClass(
                                "contact"
                            )}
                        />

                        <FieldError
                            error={errors.contact}
                            id={errorId("contact")}
                        />
                    </div>
                ) : (
                    <FormField name="contact">

                        <GuestContactInput
                            value={form.contact}
                            onChange={(value) => {

                                setForm(
                                    (previousForm) => ({
                                        ...previousForm,
                                        contact: value,
                                    })
                                );

                                clearError("contact");

                            }}
                            error={errors.contact}
                            disabled={submitting}
                        />

                    </FormField>
                )}
            </div>

            <div>
                <label
                    htmlFor="title"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                >
                    Назва оголошення{" "}
                    <span className="text-red-500">
                        *
                    </span>
                </label>

                <input
                    {...getFieldProps("title")}
                    id="title"
                    name="title"
                    type="text"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Наприклад: Продам велосипед"
                    maxLength={120}
                    className={inputClass("title")}
                />

                <div className="mt-1.5 flex items-start justify-between gap-4">
                    <div>
                        <FieldError
                            error={errors.title}
                            id={errorId("title")}
                            className="!mt-0"
                        />
                    </div>

                    <span className="shrink-0 text-xs text-slate-400">
                        {form.title.length}/120
                    </span>
                </div>
            </div>

            <div>
                <label
                    htmlFor="type"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                >
                    Тип оголошення{" "}
                    <span className="text-red-500">
                        *
                    </span>
                </label>

                <select
                    {...getFieldProps("type")}
                    id="type"
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className={inputClass("type")}
                >
                    <option value="">
                        Оберіть тип оголошення
                    </option>

                    {LISTING_TYPES.map((type) => (
                        <option
                            key={type}
                            value={type}
                        >
                            {type}
                        </option>
                    ))}
                </select>

                <FieldError
                    error={errors.type}
                    id={errorId("type")}
                />
            </div>
            <FormField name="city">

                <CityAutocomplete
                    value={form.city}
                    onChange={handleCityChange}
                    error={errors.city}
                />

            </FormField>

            <div>
                <label
                    htmlFor="street"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                >
                    Вулиця{" "}
                    <span className="font-normal text-slate-400">
                        — необов’язково
                    </span>
                </label>

                <input
                    {...getFieldProps("street")}
                    id="street"
                    name="street"
                    type="text"
                    value={form.street}
                    onChange={handleChange}
                    placeholder="Наприклад: вул. Шевченка"
                    autoComplete="street-address"
                    maxLength={120}
                    className={inputClass("street")}
                />

                <FieldError
                    error={errors.street}
                    id={errorId("street")}
                />
            </div>

            {isAuthenticated && (
                <>
                    <FormField
                        name="additionalContacts"
                        error={errors.additionalContacts}
                        errorId={errorId("additionalContacts")}
                        className={
                            errors.additionalContacts
                                ? "rounded-2xl ring-1 ring-red-400"
                                : ""
                        }
                    >

                        <ListingContacts
                            value={form.additionalContacts}
                            onChange={handleAdditionalContactsChange}
                            hidePhone={hidePhone}
                            onHidePhoneChange={(event) =>
                                setHidePhone(event.target.checked)
                            }
                            disabled={submitting}
                        />

                    </FormField>
                    <FormField name="additionalLinks">

                        <ListingAdditionalLinks
                            value={form.additionalLinks}
                            onChange={handleAdditionalLinksChange}
                            disabled={submitting}
                            error={errors.additionalLinks}
                        />

                    </FormField>
                </>
            )}


            {isAuthenticated && (
                <ListingImageUploader
                    images={images}
                    onChange={setImages}
                    disabled={submitting}
                />
            )}
            <div>
                <div className="mb-2 flex items-center justify-between gap-4">
                    <label
                        htmlFor="comment"
                        className="text-sm font-semibold text-slate-700"
                    >
                        Коментар{" "}
                        <span className="font-normal text-slate-400">
                            — необов’язково
                        </span>
                    </label>

                    <span className="text-xs text-slate-400">
                        {form.comment.length}/1500
                    </span>
                </div>

                <div className="relative">
                    <textarea
                        {...getFieldProps("comment")}
                        id="comment"
                        name="comment"
                        value={form.comment}
                        onChange={handleChange}
                        placeholder="Опишіть товар, послугу, запитання або іншу важливу інформацію"
                        rows={6}
                        maxLength={1500}
                        className={`${inputClass("comment")} block min-h-36 resize-y ${showCommentItem ? "pr-16 sm:pr-20" : ""
                            }`}
                    />

                    {showCommentItem && (
                        <button
                            type="button"
                            disabled={submitting || Boolean(claimingBootId)}
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                claimItem("p4v8n6k2m9");
                            }}
                            aria-label="Забрати чобіток"
                            className="absolute right-2 top-2 z-10 h-12 w-12 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-16 sm:w-16"
                        >
                            <img
                                src="/images/contest-boot.png"
                                alt=""
                                draggable={false}
                                className="h-full w-full object-contain drop-shadow-md"
                            />
                        </button>
                    )}
                </div>

                <FieldError
                    error={errors.comment}
                    id={errorId("comment")}
                />
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                <div className="flex items-start gap-3">
                    <svg
                        className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4" />
                        <path d="M12 16h.01" />
                    </svg>

                    <p className="text-sm leading-6 text-amber-900">
                        Після надсилання оголошення
                        отримає статус{" "}
                        <strong>«На перевірці»</strong>.
                        Воно з’явиться на головній
                        сторінці лише після схвалення
                        адміністратором.
                    </p>
                </div>
            </div>

            <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center rounded-2xl bg-blue-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
                {submitting ? (
                    <>
                        <span className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        Надсилання...
                    </>
                ) : (
                    "Надіслати на перевірку"
                )}
            </button>
        </form>
    );
}