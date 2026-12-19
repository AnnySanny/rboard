import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import {
    collection,
    doc,
    runTransaction,
    serverTimestamp,
} from "firebase/firestore";
import { useCurrentUser } from "../../../context/CurrentUserContext";
import {
    auth,
    db,
} from "../../../firebase";
import {
    normalizeContactValue,
} from "../../../utils/listings/contactUtils";
import CityAutocomplete from "../forms/CityAutocomplete";
import ListingImageUploader from "../media/ListingImageUploader";
import ListingContacts from "../details/ListingContacts";
import ListingAdditionalLinks from "../forms/ListingAdditionalLinks";
import useFormValidation from "../../../hooks/useFormValidation";
import ListingDraftPreview from "./ListingDraftPreview";
import GuestListingSuccessModal from "./GuestListingSuccessModal";
import {
    validateListingForm,
} from "../../../utils/validation/listingValidation";

import FormField from "../../ui/forms/FormField";

import FieldError from "../../ui/forms/FieldError";
import {
    parseAdditionalLink,
} from "../../../utils/listings/additionalLinks";
import GuestContactInput from "../forms/GuestContactInput";
import {
    FileText,
    MapPin,
    ContactRound,
    ArrowLeft,
    Info,
    Send,
    LoaderCircle,
    Images,
    Link2,
} from "lucide-react";

import useFormSteps from "../../../hooks/useFormSteps";

import FormModeSwitcher from "../../ui/forms/steps/FormModeSwitcher";

import FormStepper from "../../ui/forms/steps/FormStepper";

import FormNavigation from "../../ui/forms/steps/FormNavigation";



// =========================================
// КРОКИ СТВОРЕННЯ ОГОЛОШЕННЯ
// =========================================

const ALL_FORM_STEPS = [

    // Основна інформація
    {
        id: "listing",
        title: "Оголошення",
        icon: FileText,
        fields: [
            "title",
            "type",
            "comment",
        ],
    },

    // Фотографії
    {
        id: "photos",
        title: "Фото",
        icon: Images,
        authenticatedOnly: true,
        fields: [],
    },

    // Додаткові посилання
    {
        id: "links",
        title: "Посилання",
        icon: Link2,
        authenticatedOnly: true,
        fields: [
            "additionalLinks",
        ],
    },

    // Місцезнаходження
    {
        id: "location",
        title: "Місце",
        icon: MapPin,
        fields: [
            "city",
            "street",
        ],
    },

    // Контакти
    {
        id: "contacts",
        title: "Контакти",
        icon: ContactRound,
        fields: [
            "authorName",
            "contact",
            "additionalContacts",
        ],
    },

];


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
    // Успішне створення гостьового оголошення

    const [guestAttemptsLeft, setGuestAttemptsLeft] =
        useState(null);
    const [images, setImages] = useState([]);
    const {
        currentUser,
        profile: userProfile,
        status,
    } = useCurrentUser();

    const authLoading = status === "loading";

    const lastPrefilledUid = useRef(null);


    const [hidePhone, setHidePhone] = useState(false);

    const isAuthenticated =
        Boolean(currentUser);

    // =========================================
    // ДОСТУПНІ КРОКИ ДЛЯ КОРИСТУВАЧА
    // =========================================

    const FORM_STEPS = ALL_FORM_STEPS.filter(
        (step) =>
            !step.authenticatedOnly || isAuthenticated
    );


    // =========================================
    // КЕРУВАННЯ КРОКАМИ ФОРМИ
    // =========================================

    const {
        mode,
        changeMode,

        currentStep,
        maxVisitedStep,

        isStepMode,
        isFullMode,
        isFirstStep,
        isLastStep,

        nextStep,
        prevStep,
        goToStep,
        showStep,
        resetSteps,

        stepsRef,
    } = useFormSteps({
        totalSteps: FORM_STEPS.length,
        isAuthenticated,
    });
    // Відображення кроку за його ID

    const showFormStep = (stepId) => {

        const stepIndex = FORM_STEPS.findIndex(
            (step) => step.id === stepId
        );

        if (stepIndex === -1) {
            return false;
        }

        return showStep(stepIndex + 1);

    };


    // =========================================
    // ПОПЕРЕДНІЙ ПЕРЕГЛЯД
    // =========================================

    const [isPreview, setIsPreview] = useState(false);

    const previewRef = useRef(null);
    useEffect(() => {
        if (status === "guest") {
            if (lastPrefilledUid.current !== null) {
                lastPrefilledUid.current = null;

                setForm((previousForm) => ({
                    ...previousForm,
                    authorName: "",
                    contact: "",
                }));

                setHidePhone(false);
            }

            return;
        }

        if (
            status !== "ready" ||
            !currentUser?.uid ||
            !userProfile
        ) {
            return;
        }

        if (
            lastPrefilledUid.current === currentUser.uid
        ) {
            return;
        }

        lastPrefilledUid.current = currentUser.uid;

        setForm((previousForm) => ({
            ...previousForm,

            authorName:
                userProfile.login || "",

            contact:
                userProfile.phone || "",
        }));

    }, [status, currentUser?.uid, userProfile]);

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

    // =========================================
    // ВАЛІДАЦІЯ ФОРМИ
    // =========================================

    // Отримання всіх помилок
    const getFormErrors = () => {

        return validateListingForm(
            form,
            {
                isAuthenticated,
                listingTypes: LISTING_TYPES,
                emailRegex,
                phoneRegex,
            }
        );

    };

    // Перевірка конкретного кроку
    const validateStep = (stepNumber) => {

        const allErrors = getFormErrors();

        const stepFields =
            FORM_STEPS[stepNumber - 1].fields;

        const stepErrors = Object.fromEntries(
            Object.entries(allErrors).filter(
                ([field]) => stepFields.includes(field)
            )
        );

        return validate(stepErrors);

    };

    // Перевірка всієї форми перед відправленням
    const validateForm = () => {

        const allErrors = getFormErrors();

        if (isStepMode) {

            const invalidStepIndex = FORM_STEPS.findIndex(
                (step) =>
                    step.fields.some(
                        (field) => Boolean(allErrors[field])
                    )
            );

            if (invalidStepIndex !== -1) {
                goToStep(invalidStepIndex + 1);
            }
        }

        return validate(allErrors);

    };
    // =========================================
    // НАВІГАЦІЯ МІЖ КРОКАМИ
    // =========================================

    // Наступний крок
    const handleNextStep = () => {

        if (
            submitting ||
            isFullMode ||
            isLastStep
        ) {
            return;
        }

        if (!validateStep(currentStep)) {
            return;
        }

        resetErrors();

        nextStep();

    };

    // Попередній крок
    const handlePrevStep = () => {

        if (submitting) return;

        resetErrors();

        prevStep();

    };

    // Перехід через індикатор кроків
    const handleStepChange = (step) => {

        if (
            submitting ||
            step === currentStep ||
            step > maxVisitedStep
        ) {
            return;
        }

        // При переході вперед перевіряємо поточний крок
        if (
            step > currentStep &&
            !validateStep(currentStep)
        ) {
            return;
        }

        resetErrors();

        goToStep(step);

    };

    // Перемикання режиму
    const handleModeChange = (newMode) => {

        if (
            submitting ||
            !isAuthenticated ||
            mode === newMode
        ) {
            return;
        }

        resetErrors();

        changeMode(newMode);

    };

    // =========================================
    // КЕРУВАННЯ ПОПЕРЕДНІМ ПЕРЕГЛЯДОМ
    // =========================================

    // Відкриття перегляду

    const handleOpenPreview = () => {

        if (submitting) return;

        setIsPreview(true);

    };


    // Повернення до редагування

    const handleClosePreview = () => {

        if (submitting) return;

        setIsPreview(false);

        requestAnimationFrame(() => {

            stepsRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });

        });

    };


    // Прокручування до початку перегляду

    useEffect(() => {

        if (!isPreview) return;

        previewRef.current?.focus({
            preventScroll: true,
        });

        previewRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });

    }, [isPreview]);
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

        if (
            (auth.currentUser?.uid || null) !==
            (currentUser?.uid || null)
        ) {
            throw new Error("Сесія користувача змінилася.");
        }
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
        if (
            (auth.currentUser?.uid || null) !==
            (currentUser?.uid || null)
        ) {
            throw new Error("Сесія користувача змінилася.");
        }
        /*
         * У Firestore передаємо вже не File,
         * а тільки imageUrl та imagePublicId.
         */
        return createAuthenticatedListing(
            uploadedImages
        );
    };



    // =========================================
    // УСПІХ ДЛЯ АВТОРИЗОВАНИХ
    // =========================================

    const showSuccessAlert = async () => {

        await Swal.fire({

            toast: true,

            position: "top-end",

            icon: "success",

            title: "Оголошення надіслано на перевірку",

            showConfirmButton: false,

            showCloseButton: true,

            timer: 2500,

            timerProgressBar: true,

            background: "rgb(var(--color-elevated))",

            color: "rgb(var(--color-primary))",

        });

    };


    // =========================================
    // ЗАКРИТТЯ ГОСТЬОВОЇ МОДАЛКИ
    // =========================================

    const handleGuestSuccessClose = () => {

        setGuestAttemptsLeft(null);

        if (typeof onSuccess === "function") {
            onSuccess();
        }

    };


    // =========================================
    // ПЕРЕХІД ДО РЕЄСТРАЦІЇ
    // =========================================

    const handleGuestRegister = () => {

        // Закриваємо поточну модалку
        setGuestAttemptsLeft(null);

        // Відкриваємо реєстрацію після оновлення DOM
        requestAnimationFrame(() => {

            if (typeof onOpenRegister === "function") {

                onOpenRegister();

            } else {

                window.dispatchEvent(
                    new CustomEvent("rboard:open-register")
                );

            }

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
                    color: rgb(var(--color-accent));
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
            background: "rgb(var(--color-elevated))",
            color: "rgb(var(--color-primary))",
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
            background: "rgb(var(--color-elevated))",
            color: "rgb(var(--color-primary))",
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

        // На проміжних кроках не відправляємо оголошення
        if (isStepMode && !isLastStep) {
            handleNextStep();
            return;
        }

        const formIsValid = validateForm();

        if (!formIsValid) {

            setIsPreview(false);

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

            resetSteps();
            resetErrors();

            setIsPreview(false);


            // =========================================
            // УСПІШНЕ СТВОРЕННЯ ОГОЛОШЕННЯ
            // =========================================

            // Гість

            if (result.attemptsLeft !== null) {

                setGuestAttemptsLeft(
                    result.attemptsLeft
                );

                return;
            }


            // Авторизований користувач

            await showSuccessAlert();

            if (typeof onSuccess === "function") {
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
            "w-full rounded-xl border bg-input px-4 py-3 text-sm text-primary outline-none transition placeholder:text-placeholder focus:ring-4"
        );

    };

    if (authLoading) {
        return (
            <div className="flex min-h-40 items-center justify-center">
                <div className="flex items-center gap-3 text-sm font-semibold text-tertiary">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />

                    Завантаження...
                </div>
            </div>
        );
    }
    if (
        status !== "ready" &&
        status !== "guest"
    ) {
        return (
            <div className="rounded-2xl border border-danger-border bg-danger-soft px-5 py-6 text-center text-sm font-medium text-danger">
                Не вдалося перевірити доступ до створення оголошення.
            </div>
        );
    }
    return (
        <>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className={isPreview ? "hidden" : "space-y-6"}
                noValidate
            >

                {/* Керування режимами форми */}

                <div
                    ref={stepsRef}
                    className="scroll-mt-24 space-y-6"
                >

                    {/* Перемикач доступний авторизованим */}

                    {isAuthenticated && (
                        <div className="flex justify-center">

                            <FormModeSwitcher
                                mode={mode}
                                onChange={handleModeChange}
                                disabled={submitting}
                            />

                        </div>
                    )}

                    {/* Покрокова форма */}

                    {isStepMode && (
                        <FormStepper
                            steps={FORM_STEPS}
                            currentStep={currentStep}
                            maxVisitedStep={maxVisitedStep}
                            onStepChange={handleStepChange}
                            disabled={submitting}

                            summaries={{

                                listing: {
                                    primary: form.title.trim(),
                                    secondary: form.type,
                                },

                                photos: {
                                    primary: `Фото: ${images.length}`,
                                },

                                links: {
                                    primary: `Пос.: ${form.additionalLinks.filter(
                                        (link) => link.trim()
                                    ).length
                                        }`,
                                },

                                location: {
                                    primary: form.city?.name || "",
                                    secondary: form.street.trim(),
                                },

                            }}
                        />
                    )}




                </div>
                {errors.form && (
                    <div className="rounded-2xl border border-danger-border bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                        {errors.form}
                    </div>
                )}

                {/* ===================================== */}
                {/* КРОК 1. ОГОЛОШЕННЯ */}
                {/* ===================================== */}

                <div
                    className={showFormStep("listing") ? "space-y-5" : "hidden"}
                >
                    <div>
                        <div className="mb-2 flex items-center justify-between gap-4">
                            <label
                                htmlFor="title"
                                className="text-sm font-semibold text-secondary"
                            >
                                Назва оголошення{" "}
                                <span className="text-danger">*</span>
                            </label>

                            <span className="shrink-0 text-xs text-tertiary">
                                {form.title.length}/120
                            </span>
                        </div>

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

                        <FieldError
                            error={errors.title}
                            id={errorId("title")}
                        />
                    </div>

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
                    <div>
                        <div className="mb-2 flex items-center justify-between gap-4">
                            <label
                                htmlFor="comment"
                                className="text-sm font-semibold text-secondary"
                            >
                                Опис оголошення{" "}
                                <span className="font-normal text-tertiary">
                                    — необов’язково
                                </span>
                            </label>

                            <span className="text-xs text-tertiary">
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
                                rows={3}
                                maxLength={1500}
                                className={`${inputClass("comment")} block resize-y`}
                            />

                        </div>

                        <FieldError
                            error={errors.comment}
                            id={errorId("comment")}
                        />


                    </div>
                </div>
                {/* ===================================== */}
                {/* ФОТОГРАФІЇ */}
                {/* ===================================== */}

                {isAuthenticated && (

                    <div
                        className={
                            showFormStep("photos")
                                ? "space-y-5"
                                : "hidden"
                        }
                    >

                        <ListingImageUploader
                            images={images}
                            onChange={setImages}
                            disabled={submitting}
                        />

                    </div>

                )}


                {/* ===================================== */}
                {/* ДОДАТКОВІ ПОСИЛАННЯ */}
                {/* ===================================== */}

                {isAuthenticated && (

                    <div
                        className={
                            showFormStep("links")
                                ? "space-y-5"
                                : "hidden"
                        }
                    >

                        <FormField name="additionalLinks">

                            <ListingAdditionalLinks
                                value={form.additionalLinks}
                                onChange={handleAdditionalLinksChange}
                                disabled={submitting}
                                error={errors.additionalLinks}
                                defaultOpen={isStepMode}
                            />

                        </FormField>

                    </div>

                )}


                {/* ===================================== */}
                {/* МІСЦЕЗНАХОДЖЕННЯ */}
                {/* ===================================== */}

                <div
                    className={showFormStep("location") ? "space-y-5" : "hidden"}
                >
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
                            className="mb-2 block text-sm font-semibold text-secondary"
                        >
                            Вулиця{" "}
                            <span className="font-normal text-tertiary">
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
                </div>
                {/* ===================================== */}
                {/* КРОК 3. КОНТАКТИ */}
                {/* ===================================== */}

                <div
                    className={showFormStep("contacts") ? "space-y-5" : "hidden"}
                >
                    <div className="grid grid-cols-1 gap-5">
                        <div>
                            <label
                                htmlFor="authorName"
                                className="mb-2 block text-sm font-semibold text-secondary"
                            >
                                Ваше ім’я{" "}
                                <span className="text-danger">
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
                                    className="mb-2 block text-sm font-semibold text-secondary"
                                >
                                    Зв’язок із вами{" "}
                                    <span className="text-danger">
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

                    {/* Додаткові контакти */}

                    {isAuthenticated && (

                        <FormField
                            name="additionalContacts"
                            error={errors.additionalContacts}
                            errorId={errorId("additionalContacts")}
                            className={
                                errors.additionalContacts
                                    ? "rounded-2xl ring-1 ring-danger/60"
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

                    )}

                </div>

                {/* Попередження про модерацію */}

                <div
                    className={`
        mx-auto flex w-fit max-w-full items-center justify-center gap-2
        rounded-xl border border-warning-border
        bg-warning-soft px-3 py-2
        text-center text-[11px] font-semibold
        text-warning sm:text-xs
        ${isLastStep || isFullMode
                            ? "visible"
                            : "invisible"
                        }
    `}
                >
                    <Info
                        size={16}
                        strokeWidth={2}
                        className="shrink-0"
                    />

                    <span>
                        Оголошення з’явиться після перевірки.
                    </span>
                </div>

                {/* ===================================== */}
                {/* НАВІГАЦІЯ */}
                {/* ===================================== */}

                <FormNavigation
                    isFirstStep={isFirstStep}
                    isLastStep={isLastStep}
                    isFullMode={isFullMode}
                    onBack={handlePrevStep}
                    onNext={handleNextStep}
                    onPreview={isAuthenticated ? handleOpenPreview : undefined}
                    submitting={submitting}
                    submitLabel="Відправити"
                />


            </form>

            {/* ===================================== */}
            {/* ПОПЕРЕДНІЙ ПЕРЕГЛЯД */}
            {/* ===================================== */}

            {isPreview && (

                <div
                    ref={previewRef}
                    tabIndex={-1}
                    className="min-w-0 scroll-mt-24
                    space-y-6 outline-none"
                >

                    {/* Повернення до форми */}

                    <button
                        type="button"
                        onClick={handleClosePreview}
                        disabled={submitting}
                        className="inline-flex items-center
                        gap-2 text-sm font-semibold
                        text-accent transition
                        hover:opacity-75
                        disabled:cursor-not-allowed
                        disabled:opacity-50"
                    >

                        <ArrowLeft
                            size={18}
                            strokeWidth={2}
                        />

                        Повернутися до редагування

                    </button>


                    {/* Перегляд оголошення */}

                    <ListingDraftPreview
                        form={form}
                        images={images}
                        isAuthenticated={isAuthenticated}
                        hidePhone={hidePhone}
                        userProfile={userProfile}
                    />


                    {/* Інформація про модерацію */}

                    <div
                        className="mx-auto flex w-fit max-w-full
                        items-center justify-center gap-2
                        rounded-xl border border-warning-border
                        bg-warning-soft px-3 py-2
                        text-center text-[11px] font-semibold
                        text-warning sm:text-xs"
                    >

                        <Info
                            size={16}
                            strokeWidth={2}
                            className="shrink-0"
                        />

                        <span>
                            Оголошення з’явиться після перевірки.
                        </span>

                    </div>


                    {/* Відправлення оголошення */}

                    <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                            formRef.current?.requestSubmit()
                        }
                        className="flex h-12 w-full items-center
                        justify-center gap-2 rounded-xl
                        bg-brand px-5 text-sm font-bold
                        text-on-brand transition
                        hover:bg-brand-hover
                        active:scale-[0.98]
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                        sm:h-14 sm:text-base"
                    >

                        {submitting ? (

                            <>
                                <LoaderCircle
                                    size={19}
                                    className="animate-spin"
                                />

                                Надсилання...
                            </>

                        ) : (

                            <>
                                <Send size={19} />

                                Відправити оголошення
                            </>

                        )}

                    </button>

                </div>

            )}

            {/* ===================================== */}
            {/* УСПІШНЕ СТВОРЕННЯ ДЛЯ ГОСТЯ */}
            {/* ===================================== */}

            {guestAttemptsLeft !== null && (

                <GuestListingSuccessModal
                    attemptsLeft={guestAttemptsLeft}
                    onClose={handleGuestSuccessClose}
                    onRegister={handleGuestRegister}
                />

            )}

        </>
    );
}