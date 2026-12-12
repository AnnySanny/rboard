import { useState, useRef } from "react";
import {
    createAdminLog,
    ADMIN_LOG_ACTIONS,
} from "../../../../utils/admin/adminLogger";
import { useLocation, useNavigate } from "react-router-dom";
import {
    buildListingSearchTokens,
} from "../../../../utils/listings/listingSearch";
import useFormValidation from "../../../../hooks/useFormValidation";
import {
    validateProductForm,
} from "../../../../utils/validation/productValidation";
import { useCurrentUser } from "../../../../context/CurrentUserContext";
import FormField from "../../../ui/forms/FormField";

import FieldError from "../../../ui/forms/FieldError";
import {
    ShoppingBag,
    Wallet,
    ListChecks,
    Images,
    Truck,
    Plus,
    Trash2,
    Store,
    Package,
    MapPin,
    Mail,
    Link2,
    Copy,
} from "lucide-react";
import PartnerListingProgressModal from "../../../ui/PartnerListingProgressModal";
import Swal from "sweetalert2";

import { auth, db } from "../../../../firebase";
import {
    invalidateHomeListingsCache,
    invalidateHomeListingCache,
} from "../../../../utils/cache/homeListingsCache";
import {
    collection,
    doc,
    getDocFromServer,
    setDoc,
    updateDoc,
    serverTimestamp,
} from "firebase/firestore";

import {
    normalizeContactValue,
} from "../../../../utils/listings/contactUtils";

import ProductCategoriesManager from "../categories//ProductCategoriesManager";
import ListingImageUploader from "../../../listings/media/ListingImageUploader";
import CityAutocomplete from "../../../listings/forms/CityAutocomplete";


const labelClass =
    "mb-1.5 block text-sm font-semibold text-secondary";

const deliveryOptions = [
    {
        key: "pickup",
        label: "Самовивіз",
        Icon: Store,
    },
    {
        key: "localDelivery",
        label: "Доставка по району",
        Icon: MapPin,
    },
    {
        key: "ukraineDelivery",
        label: "Доставка по Україні",
        Icon: Truck,
    },
    {
        key: "novaPoshta",
        label: "Нова пошта",
        Icon: Package,
    },
    {
        key: "ukrposhta",
        label: "Укрпошта",
        Icon: Mail,
    },
];
const CLOUDINARY_CLOUD_NAME = "djjhf64uc";
const CLOUDINARY_UPLOAD_PRESET = "user_photos";

const Toast = Swal.mixin({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 6000,
    timerProgressBar: true,
});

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

    if (!response.ok || !data.secure_url || !data.public_id) {
        throw new Error(
            data.error?.message ||
            "Не вдалося завантажити фотографію."
        );
    }

    return {
        imageUrl: data.secure_url,
        imagePublicId: data.public_id,
    };
};
const createInitialForm = () => ({
    title: "",
    city: null,
    description: "",

    orderUrl: "",
    hasCondition: false,
    condition: "",

    retailPrice: "",

    hasDiscount: false,
    discountPercent: "",

    hasWholesalePrice: false,
    wholesalePrice: "",

    attributes: [],

    delivery: {
        pickup: false,
        localDelivery: false,
        ukraineDelivery: false,
        novaPoshta: false,
        ukrposhta: false,
    },
});
const createFormFromListing = (listing) => {
    if (!listing) {
        return createInitialForm();
    }

    const product = listing.product || {};

    return {
        ...createInitialForm(),

        title: listing.title || "",
        city: typeof listing.city === "string"
            ? { name: listing.city }
            : listing.city || null,
        description: listing.comment || "",
        orderUrl: product.orderUrl || "",
        hasCondition: ["new", "used"].includes(
            product.condition
        ),

        condition: product.condition || "",

        retailPrice:
            product.retailPriceCents != null
                ? String(product.retailPriceCents / 100)
                : "",

        hasDiscount: Number(product.discountPercent) > 0,

        discountPercent:
            Number(product.discountPercent) > 0
                ? String(product.discountPercent)
                : "",

        hasWholesalePrice:
            Number(product.wholesalePriceCents) > 0,

        wholesalePrice:
            product.wholesalePriceCents != null
                ? String(product.wholesalePriceCents / 100)
                : "",

        attributes: Array.isArray(product.attributes)
            ? product.attributes.map((attribute) => ({
                id: crypto.randomUUID(),
                name: attribute.name || "",
                value: attribute.value || "",
            }))
            : [],

        delivery: {
            pickup:
                product.delivery?.pickup === true,

            localDelivery:
                product.delivery?.localDelivery === true,

            ukraineDelivery:
                product.delivery?.ukraineDelivery === true,

            novaPoshta:
                product.delivery?.novaPoshta === true,

            ukrposhta:
                product.delivery?.ukrposhta === true,
        },
    };
};

const createInitialImages = (listing) => {
    if (!Array.isArray(listing?.images)) {
        return [];
    }

    return listing.images
        .filter((image) => image?.imageUrl)
        .map((image, index) => ({
            id: `existing-${index}-${image.imagePublicId || ""}`,

            isExisting: true,

            imageUrl: image.imageUrl,

            imagePublicId:
                image.imagePublicId || null,

            previewUrl: image.imageUrl,
        }));
};
const formatPrice = (value) =>
    new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(value);

const parsePrice = (value) => {
    if (
        !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(
            String(value).trim()
        )
    ) {
        return null;
    }

    const cents = Math.round(Number(value) * 100);

    return Number.isSafeInteger(cents) &&
        cents > 0 &&
        cents <= 10000000000
        ? cents
        : null;
};
const normalizeOrderUrl = (value) => {
    const trimmed = String(value || "").trim();

    if (!trimmed) return null;

    try {
        const url = new URL(trimmed);

        if (!["https:", "http:"].includes(url.protocol)) {
            return null;
        }

        if (!url.hostname || url.username || url.password) {
            return null;
        }

        return url.href;

    } catch {
        return null;
    }
};
function SectionTitle({ icon: Icon, children }) {
    return (
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-primary">
            <Icon
                size={18}
                className="text-accent"
            />
            {children}
        </h2>
    );
}

function ToggleField({
    checked,
    onChange,
    title,
    description,
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-muted p-4 transition hover:border-accent-border">

            <span>
                <span className="block text-sm font-bold text-primary">
                    {title}
                </span>

                {description && (
                    <span className="mt-1 block text-xs text-tertiary">
                        {description}
                    </span>
                )}
            </span>

            <input
                type="checkbox"
                checked={checked}
                onChange={(event) =>
                    onChange(event.target.checked)
                }
                className="h-5 w-5 shrink-0 accent-brand"
            />

        </label>
    );
}

export default function ProductCreateForm({
    initialListing = null,
    onSaved,
    adminMode = false,
}) {

    const {
        currentUser,
        status,
    } = useCurrentUser();
    const isEdit = Boolean(initialListing?.id);

    const location = useLocation();
    const navigate = useNavigate();

    const copyListing =
        !isEdit &&
            !adminMode &&
            currentUser?.uid &&
            location.state?.productCopy?.uid === currentUser.uid
            ? location.state.productCopy.data
            : null;

    const sourceListing =
        initialListing || copyListing;

    const [form, setForm] = useState(() =>
        createFormFromListing(sourceListing)
    );
    const [selectedCategory, setSelectedCategory] =
        useState(() => {
            const product = sourceListing?.product;

            if (!product?.categoryId) {
                return null;
            }

            return {
                id: product.categoryId,
                name: product.categoryName || "",
            };
        });

    const [images, setImages] = useState(() =>
        createInitialImages(initialListing)
    );



    const [submitting, setSubmitting] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const {
        formRef,
        errors,
        validate,
        clearError,
        inputClass,
        getFieldProps,
        errorId,
    } = useFormValidation();
    const submittingRef = useRef(false);
    const partnerUid = adminMode
        ? initialListing?.partnerUid
        : currentUser?.uid;

    const updateField = (field, value) => {

        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        clearError(field);


        // Помилки залежних полів

        if (field === "retailPrice") {

            clearError(
                "discountPercent",
                "wholesalePrice"
            );

        }

        if (field === "hasCondition") {

            clearError("condition");

        }

        if (field === "hasDiscount") {

            clearError("discountPercent");

        }

        if (field === "hasWholesalePrice") {

            clearError("wholesalePrice");

        }

    };

    const handleCategoryChange = (category) => {

        setSelectedCategory(category);

        clearError("category");

    };


    const handleImagesChange = (nextImages) => {

        setImages(nextImages);

        clearError("images");

    };
    const handleChange = (event) => {
        const { name, value, checked, type } = event.target;

        updateField(
            name,
            type === "checkbox" ? checked : value
        );
    };

    // Розрахунок ціни зі знижкою

    const retailCents = parsePrice(form.retailPrice);

    const discountPercent = Number(form.discountPercent);

    const validDiscount =
        Number.isInteger(discountPercent) &&
        discountPercent >= 1 &&
        discountPercent <= 99;

    const discountedCents =
        form.hasDiscount &&
            retailCents !== null &&
            validDiscount
            ? Math.round(
                retailCents * (100 - discountPercent) / 100
            )
            : null;

    const discountedPrice =
        discountedCents !== null
            ? discountedCents / 100
            : null;

    // Характеристики

    const handleAddAttribute = () => {
        const newAttribute = {
            id: crypto.randomUUID(),
            name: "",
            value: "",
        };

        setForm((previous) => {
            if (previous.attributes.length >= 10) {
                return previous;
            }

            return {
                ...previous,
                attributes: [
                    ...previous.attributes,
                    newAttribute,
                ],
            };
        });
    };

    const handleAttributeChange = (
        id,
        field,
        value
    ) => {

        setForm((previous) => ({

            ...previous,

            attributes: previous.attributes.map(
                (attribute) =>

                    attribute.id === id
                        ? {
                            ...attribute,
                            [field]: value,
                        }
                        : attribute

            ),

        }));

        clearError(
            `attribute-${id}-${field}`
        );

    };
    const handleRemoveAttribute = (id) => {

        setForm((previous) => ({

            ...previous,

            attributes: previous.attributes.filter(
                (attribute) => attribute.id !== id
            ),

        }));

        clearError(
            `attribute-${id}-name`,
            `attribute-${id}-value`,
            "attributes"
        );

    };

    // Доставка

    const handleDeliveryChange = (key, checked) => {
        setForm((previous) => ({
            ...previous,

            delivery: {
                ...previous.delivery,
                [key]: checked,
            },
        }));
    };

    // Перевірка форми

    const validateForm = () => {

        const newErrors = validateProductForm(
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
        );

        return validate(newErrors);

    };
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current || !validateForm()) {
            return;
        }

        const user = auth.currentUser;

        if (
            status !== "ready" ||
            !user ||
            user.uid !== currentUser?.uid
        ) {
            Toast.fire({
                icon: "error",
                title: "Необхідна авторизація.",
            });

            return;
        }

        if (adminMode && !isEdit) {
            return;
        }

        if (
            isEdit &&
            (
                initialListing.listingKind !== "partner" ||
                initialListing.partnerType !== "retail" ||
                !initialListing.partnerUid ||
                initialListing.author?.uid !== partnerUid ||
                (!adminMode && partnerUid !== user.uid) ||
                initialListing.partnerUid !== partnerUid
            )
        ) {
            Toast.fire({
                icon: "error",
                title: "Немає доступу до редагування товару.",
            });

            return;
        }

        submittingRef.current = true;
        setSubmitting(true);

        let uploadedImages = [];
        let listingSaved = false;

        try {
            // Перевірка доступу

            const [
                userSnapshot,
                partnerSnapshot,
                categorySnapshot,
            ] = await Promise.all([

                getDocFromServer(
                    doc(db, "users", user.uid)
                ),

                adminMode
                    ? Promise.resolve(null)
                    : getDocFromServer(
                        doc(db, "partners", user.uid)
                    ),

                getDocFromServer(
                    doc(
                        db,
                        "partners",
                        partnerUid,
                        "categories",
                        selectedCategory.id
                    )
                ),
            ]);

            if (!userSnapshot.exists()) {
                throw new Error(
                    "Профіль користувача не знайдено."
                );
            }

            const userData = userSnapshot.data();

            if (adminMode) {
                if (
                    userData.role !== "admin" ||
                    userData.blocked === true
                ) {
                    throw new Error(
                        "Необхідні права адміністратора."
                    );
                }
            } else {
                if (!partnerSnapshot?.exists()) {
                    throw new Error(
                        "Профіль партнера не знайдено."
                    );
                }

                const partnerData = partnerSnapshot.data();

                if (
                    userData.role !== "user" ||
                    userData.blocked === true ||
                    userData.partner !== true ||
                    userData.partnerType !== "retail" ||
                    partnerData.active !== true ||
                    partnerData.partnerType !== "retail"
                ) {
                    throw new Error(
                        "Ваш акаунт не має доступу до товарів."
                    );
                }
            }

            // Перевірка категорії

            if (
                !categorySnapshot.exists() ||
                categorySnapshot.data().active !== true
            ) {
                setSelectedCategory(null);

                throw new Error(
                    "Категорія більше не доступна. Оберіть іншу категорію."
                );
            }

            const categoryData = categorySnapshot.data();

            // Завантаження тільки нових фотографій

            const uploadResults = await Promise.allSettled(
                images.map(async (image) => {

                    if (image.isExisting && image.imageUrl) {
                        return {
                            imageUrl: image.imageUrl,
                            imagePublicId:
                                image.imagePublicId || null,
                        };
                    }

                    if (!image.file) {
                        throw new Error(
                            "Некоректна фотографія."
                        );
                    }

                    return uploadToCloudinary(image.file);
                })
            );

            uploadedImages = uploadResults
                .filter(
                    (result, index) =>
                        result.status === "fulfilled" &&
                        !images[index].isExisting
                )
                .map((result) => result.value);

            const failedUpload = uploadResults.find(
                (result) => result.status === "rejected"
            );

            if (failedUpload) {
                throw new Error(
                    failedUpload.reason?.message ||
                    "Не вдалося завантажити фотографії."
                );
            }

            const finalImages = uploadResults.map(
                (result) => result.value
            );

            if (auth.currentUser?.uid !== user.uid) {
                throw new Error(
                    "Сесія користувача змінилася."
                );
            }

            // Загальні дані товару

            const productData = {
                categoryId: categorySnapshot.id,

                categoryName: categoryData.name,

                orderUrl: normalizeOrderUrl(form.orderUrl),

                condition: form.hasCondition
                    ? form.condition
                    : null,

                currency: "UAH",

                retailPriceCents: retailCents,

                discountPercent: form.hasDiscount
                    ? discountPercent
                    : 0,

                wholesalePriceCents: form.hasWholesalePrice
                    ? parsePrice(form.wholesalePrice)
                    : null,

                attributes: form.attributes.map(
                    (attribute) => ({
                        name: attribute.name.trim(),
                        value: attribute.value.trim(),
                    })
                ),

                delivery: {
                    ...form.delivery,
                },
            };

            const listingRef = isEdit
                ? doc(
                    db,
                    "listings",
                    initialListing.id
                )
                : doc(
                    collection(db, "listings")
                );

            const listingData = {
                title: form.title.trim(),

                city: {
                    id: form.city?.id ?? null,
                    name: form.city?.name?.trim() || "",
                    region: form.city?.region?.trim() || "",
                    district: form.city?.district?.trim() || "",
                    latitude: form.city?.latitude ?? null,
                    longitude: form.city?.longitude ?? null,
                },

                comment: form.description.trim(),
                images: finalImages,
                product: productData,
                updatedAt: serverTimestamp(),
            };

            // РЕДАГУВАННЯ АДМІНІСТРАТОРОМ

            if (adminMode) {
                await updateDoc(listingRef, {
                    ...listingData,

                    searchTokens: buildListingSearchTokens({
                        ...initialListing,
                        ...listingData,
                    }),
                });

                listingSaved = true;

                try {
                    await createAdminLog({
                        action:
                            ADMIN_LOG_ACTIONS.LISTING_UPDATED,

                        category: "listings",

                        title: "Відредаговано партнерський товар",

                        description:
                            `Внесено зміни до товару «${listingData.title}»`,

                        targetId: listingRef.id,

                        targetName: listingData.title,
                    });

                } catch (error) {
                    console.warn(
                        "Не вдалося створити адміністративний лог:",
                        error
                    );
                }
            }

            // РЕДАГУВАННЯ ВЛАСНИКОМ

            else if (isEdit) {
                await updateDoc(listingRef, {
                    ...listingData,

                    status: "pending",

                    approvedAt: null,
                    expiresAt: null,

                    moderation: {
                        reviewedBy: null,
                        reviewedAt: null,
                        rejectionReason: null,
                    },
                });

                listingSaved = true;
            }

            // СТВОРЕННЯ НОВОГО ТОВАРУ

            else {
                const authorName = String(
                    userData.login || ""
                ).trim();

                if (!authorName) {
                    throw new Error(
                        "У профілі відсутнє ім'я користувача."
                    );
                }

                const contact =
                    userData.privacy?.hidePhone === false &&
                        userData.hidePhoneInListings !== true
                        ? String(userData.phone || "").trim()
                        : "";

                const normalizedContact = contact
                    ? normalizeContactValue(contact) || ""
                    : "";

                await setDoc(listingRef, {
                    ...listingData,

                    authorName,

                    normalizedAuthorName: authorName
                        .toLowerCase()
                        .replace(/\s+/g, " "),

                    type: "Продаж",

                    contact: normalizedContact,
                    contactOriginal: contact,
                    hidePhone: !normalizedContact,

                    status: "pending",

                    views: 0,
                    favoriteUserIds: [],

                    author: {
                        isAuthenticated: true,
                        uid: user.uid,
                        login: authorName,
                        phone: normalizedContact,
                        label: "Авторизований користувач",
                    },

                    moderation: {
                        reviewedBy: null,
                        reviewedAt: null,
                        rejectionReason: null,
                    },

                    createdAt: serverTimestamp(),

                    approvedAt: null,
                    expiresAt: null,

                    listingKind: "partner",
                    partnerType: "retail",
                    partnerUid: user.uid,
                });

                listingSaved = true;
            }

            // Очищення кешу власних оголошень

            try {
                if (partnerUid) {
                    localStorage.removeItem(
                        `rboard:user-listings:v1:${partnerUid}`
                    );
                }
            } catch {
                // localStorage може бути недоступним
            }

            // При редагуванні очищаємо кешовані
            // списки головної з відповідним товаром

            if (isEdit) {
                if (
                    adminMode &&
                    initialListing?.status === "approved"
                ) {
                    invalidateHomeListingsCache();
                } else {
                    invalidateHomeListingCache(initialListing.id);
                }
            }

            // Сповіщення адміністратора
            // Тільки при діях власника товару

            if (!adminMode) {
                try {
                    const city = listingData.city.name;
                    const response = await fetch(
                        "/.netlify/functions/notify-admin",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type": "application/json",
                            },

                            body: JSON.stringify({
                                action: isEdit
                                    ? "updated"
                                    : "created",

                                listingId: listingRef.id,

                                title: listingData.title,

                                author: isEdit
                                    ? initialListing.authorName || ""
                                    : userData.login || "",

                                isAuthenticated: true,

                                description: listingData.comment,

                                city,

                                type: "Продаж",
                            }),
                        }
                    );

                    if (!response.ok) {
                        console.warn(
                            "Не вдалося повідомити адміністратора:",
                            response.status
                        );
                    }

                } catch (error) {
                    console.warn(
                        "Помилка сповіщення адміністратора:",
                        error
                    );
                }
            }

            // Очищення локальних фотографій

            images.forEach((image) => {
                if (!image.isExisting && image.previewUrl) {
                    URL.revokeObjectURL(
                        image.previewUrl
                    );
                }
            });

            setSaveSuccess(true);

            await new Promise((resolve) =>
                setTimeout(resolve, 1500)
            );

            if (isEdit) {
                onSaved?.();
                return;
            }

            setImages([]);
            setForm(createInitialForm());
            setSelectedCategory(null);

            // Перенаправлення до оголошень користувача
            navigate("/user/listings", {
                replace: true,
            });

        } catch (error) {
            console.error(
                "Помилка збереження товару:",
                error
            );

            if (!listingSaved && uploadedImages.length > 0) {
                console.warn(
                    "Фотографії завантажені, але товар не збережено:",
                    uploadedImages.map(
                        (image) => image.imagePublicId
                    )
                );
            }

            Toast.fire({
                icon: "error",

                title: "Помилка збереження",

                text:
                    error.code === "permission-denied"
                        ? "Недостатньо прав доступу."
                        : error.message ||
                        "Не вдалося зберегти товар.",
            });

            submittingRef.current = false;
            setSubmitting(false);
            setSaveSuccess(false);
        }
    };

    return (

        <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-6"
            noValidate
        >
            <fieldset
                disabled={submitting}
                className="min-w-0 space-y-6 disabled:opacity-70"
            >
                {copyListing && (
                    <div className="flex items-start gap-3 rounded-xl border border-accent-border bg-accent-soft/70 p-3.5">

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">

                            <Copy size={18} />

                        </div>

                        <div className="min-w-0">

                            <p className="text-sm font-bold text-accent">

                                Дані товару скопійовано

                            </p>

                            <p className="mt-1 text-xs leading-5 text-secondary">

                                Перевірте заповнені поля, внесіть необхідні
                                зміни та додайте фотографії нового товару.

                            </p>

                        </div>

                    </div>
                )}
                {/* ОСНОВНА ІНФОРМАЦІЯ */}

                <section>

                    <SectionTitle icon={ShoppingBag}>
                        Основна інформація
                    </SectionTitle>

                    <div className="space-y-4">

                        <div>
                            <label
                                htmlFor="productTitle"
                                className={labelClass}
                            >
                                Назва товару *
                            </label>

                            <input
                                {...getFieldProps("title")}
                                id="productTitle"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                maxLength={120}
                                placeholder="Введіть назву товару"
                                className={inputClass("title")}
                            />

                            <FieldError
                                error={errors.title}
                                id={errorId("title")}
                            />
                        </div>
                        <div className="min-w-0">
                            <FormField name="city">

                                <CityAutocomplete
                                    value={form.city}
                                    onChange={(city) =>
                                        updateField("city", city)
                                    }
                                    error={errors.city}
                                />

                            </FormField>
                        </div>
                        <FormField
                            name="category"
                            error={errors.category}
                            errorId={errorId("category")}
                            className={
                                errors.category
                                    ? "rounded-2xl ring-1 ring-danger/60"
                                    : ""
                            }
                        >

                            <ProductCategoriesManager
                                key={partnerUid}
                                partnerUid={partnerUid}
                                value={selectedCategory}
                                onChange={handleCategoryChange}
                                disabled={submitting}
                                allowManage={!adminMode}
                            />

                        </FormField>

                        <div>
                            <label
                                htmlFor="productDescription"
                                className={labelClass}
                            >
                                Опис товару *
                            </label>

                            <textarea
                                {...getFieldProps("description")}
                                id="productDescription"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                maxLength={3000}
                                rows={5}
                                placeholder="Опишіть товар, його особливості та переваги..."
                                className={`${inputClass("description")} resize-y`}
                            />

                            <div className="mt-1.5 flex items-start justify-between gap-3">

                                <div className="min-w-0">

                                    <FieldError
                                        error={errors.description}
                                        id={errorId("description")}
                                        className="!mt-0"
                                    />

                                </div>

                                <span className="shrink-0 text-xs text-tertiary">

                                    {form.description.length}/3000

                                </span>

                            </div>
                        </div>

                        <ToggleField
                            checked={form.hasCondition}
                            onChange={(checked) =>
                                updateField(
                                    "hasCondition",
                                    checked
                                )
                            }
                            title="Вказати стан товару"
                            description="Новий або вживаний товар"
                        />

                        {form.hasCondition && (

                            <FormField
                                name="condition"
                                error={errors.condition}
                                errorId={errorId("condition")}
                            >

                                <div className="grid grid-cols-2 gap-3">

                                    {[
                                        {
                                            value: "new",
                                            label: "Новий",
                                        },
                                        {
                                            value: "used",
                                            label: "Вживаний",
                                        },
                                    ].map((item) => (

                                        <label
                                            key={item.value}
                                            className="cursor-pointer"
                                        >

                                            <input
                                                type="radio"
                                                name="condition"
                                                value={item.value}
                                                checked={
                                                    form.condition === item.value
                                                }
                                                onChange={handleChange}
                                                aria-describedby={
                                                    errors.condition
                                                        ? errorId("condition")
                                                        : undefined
                                                }
                                                className="peer sr-only"
                                            />

                                            <div
                                                className={`rounded-xl border px-4 py-3 text-center text-sm font-semibold transition peer-focus-visible:ring-4 peer-focus-visible:ring-accent/20
                            ${errors.condition
                                                        ? "border-danger/60 bg-danger-soft text-danger"
                                                        : form.condition === item.value
                                                            ? "border-accent bg-accent-soft text-accent"
                                                            : "border-border bg-surface text-secondary hover:bg-hover"
                                                    }`}
                                            >

                                                {item.label}

                                            </div>

                                        </label>

                                    ))}

                                </div>

                            </FormField>

                        )}

                    </div>

                </section>

                {/* ВАРТІСТЬ ТОВАРУ */}

                <section className="border-t border-border pt-5">

                    <SectionTitle icon={Wallet}>
                        Вартість товару
                    </SectionTitle>

                    <div className="space-y-4">

                        <div>
                            <label
                                htmlFor="retailPrice"
                                className={labelClass}
                            >
                                Роздрібна ціна *
                            </label>

                            <div className="relative">

                                <input
                                    {...getFieldProps("retailPrice")}
                                    id="retailPrice"
                                    name="retailPrice"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.retailPrice}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    className={`${inputClass("retailPrice")} pr-16`}
                                />

                                <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-tertiary">
                                    грн
                                </span>
                            </div>
                            <FieldError
                                error={errors.retailPrice}
                                id={errorId("retailPrice")}
                            />
                        </div>

                        <ToggleField
                            checked={form.hasDiscount}
                            onChange={(checked) =>
                                updateField(
                                    "hasDiscount",
                                    checked
                                )
                            }
                            title="Додати знижку"
                            description="Товар буде позначено як акційний"
                        />

                        {form.hasDiscount && (
                            <div className="rounded-2xl border border-danger-border bg-danger-soft/50 p-4">

                                <label
                                    htmlFor="discountPercent"
                                    className={labelClass}
                                >
                                    Розмір знижки, %
                                </label>

                                <input
                                    {...getFieldProps("discountPercent")}
                                    id="discountPercent"
                                    name="discountPercent"
                                    type="number"
                                    min="1"
                                    max="99"
                                    step="1"
                                    value={form.discountPercent}
                                    onChange={handleChange}
                                    placeholder="Наприклад, 20"
                                    className={inputClass("discountPercent")}
                                />

                                <FieldError
                                    error={errors.discountPercent}
                                    id={errorId("discountPercent")}
                                />

                                {discountedPrice !== null &&
                                    discountedPrice > 0 && (
                                        <div className="mt-4 rounded-xl border border-danger-border bg-surface p-4">

                                            <p className="text-xs font-medium text-tertiary">
                                                Ціна зі знижкою
                                            </p>

                                            <div className="mt-2 flex flex-wrap items-center gap-3">

                                                <span className="text-2xl font-black text-danger">
                                                    {formatPrice(discountedPrice)} грн
                                                </span>

                                                <span className="text-sm text-tertiary line-through">
                                                    {formatPrice(retailCents / 100)} грн
                                                </span>

                                                <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-on-brand dark:bg-danger-soft dark:text-danger">
                                                    -{discountPercent}%
                                                </span>

                                            </div>

                                            <p className="mt-2 text-xs font-medium text-success">
                                                Економія:{" "}
                                                {formatPrice(
                                                    (retailCents - discountedCents) / 100
                                                )} грн
                                            </p>

                                        </div>
                                    )}

                            </div>
                        )}

                        <ToggleField
                            checked={form.hasWholesalePrice}
                            onChange={(checked) =>
                                updateField(
                                    "hasWholesalePrice",
                                    checked
                                )
                            }
                            title="Вказати оптову ціну"
                            description="Додаткова вартість для оптових покупців"
                        />

                        {form.hasWholesalePrice && (
                            <div className="rounded-2xl border border-accent-border bg-accent-soft/50 p-4">

                                <label
                                    htmlFor="wholesalePrice"
                                    className={labelClass}
                                >
                                    Оптова ціна, грн
                                </label>

                                <input
                                    {...getFieldProps("wholesalePrice")}
                                    id="wholesalePrice"
                                    name="wholesalePrice"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.wholesalePrice}
                                    onChange={handleChange}
                                    placeholder="Введіть оптову ціну"
                                    className={inputClass("wholesalePrice")}
                                />

                                <FieldError
                                    error={errors.wholesalePrice}
                                    id={errorId("wholesalePrice")}
                                />

                            </div>
                        )}

                    </div>

                </section>

                {/* ХАРАКТЕРИСТИКИ */}

                <section className="border-t border-border pt-5">

                    <div className="flex items-start justify-between gap-3">

                        <SectionTitle icon={ListChecks}>
                            Характеристики товару
                        </SectionTitle>

                        <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                            {form.attributes.length}/10
                        </span>

                    </div>

                    <p className="mb-4 text-xs text-tertiary">
                        Додавайте власні характеристики:
                        розмір, колір, матеріал, виробник тощо.
                    </p>

                    <div className="space-y-3" data-validation-field="attributes">

                        {form.attributes.map((attribute) => {

                            const nameField =
                                `attribute-${attribute.id}-name`;

                            const valueField =
                                `attribute-${attribute.id}-value`;

                            return (

                                <div
                                    key={attribute.id}
                                    className={`flex items-start gap-2 rounded-xl border p-3
                ${errors[nameField] || errors[valueField]
                                            ? "border-danger-border bg-danger-soft/30"
                                            : "border-border bg-muted"
                                        }`}
                                >

                                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">

                                        {/* Назва характеристики */}

                                        <div className="min-w-0">

                                            <input
                                                {...getFieldProps(nameField)}
                                                value={attribute.name}
                                                maxLength={60}
                                                aria-label="Назва характеристики"
                                                onChange={(event) =>
                                                    handleAttributeChange(
                                                        attribute.id,
                                                        "name",
                                                        event.target.value
                                                    )
                                                }
                                                placeholder="Назва"
                                                className={inputClass(nameField)}
                                            />

                                            <FieldError
                                                error={errors[nameField]}
                                                id={errorId(nameField)}
                                            />

                                        </div>


                                        {/* Значення характеристики */}

                                        <div className="min-w-0">

                                            <input
                                                {...getFieldProps(valueField)}
                                                value={attribute.value}
                                                maxLength={200}
                                                aria-label="Значення характеристики"
                                                onChange={(event) =>
                                                    handleAttributeChange(
                                                        attribute.id,
                                                        "value",
                                                        event.target.value
                                                    )
                                                }
                                                placeholder="Значення"
                                                className={inputClass(valueField)}
                                            />

                                            <FieldError
                                                error={errors[valueField]}
                                                id={errorId(valueField)}
                                            />

                                        </div>

                                    </div>


                                    {/* Видалення характеристики */}

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveAttribute(
                                                attribute.id
                                            )
                                        }
                                        aria-label="Видалити характеристику"
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-danger transition hover:bg-danger-soft"
                                    >

                                        <Trash2 size={18} />

                                    </button>
                                </div>

                            );

                        })}

                        {form.attributes.length < 10 && (
                            <button
                                type="button"
                                onClick={handleAddAttribute}
                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-accent/50 bg-accent-soft px-4 py-3 text-sm font-semibold text-accent transition hover:bg-accent/20"
                            >
                                <Plus size={18} />
                                Додати характеристику
                            </button>
                        )}

                        {form.attributes.length >= 10 && (
                            <p className="text-center text-xs font-medium text-tertiary">
                                Досягнуто максимальної кількості характеристик
                            </p>
                        )}
                        <FieldError
                            error={errors.attributes}
                            id={errorId("attributes")}
                        />
                    </div>

                </section>

                {/* ФОТОГРАФІЇ */}

                <section className="border-t border-border pt-5">

                    <SectionTitle icon={Images}>
                        Фотографії товару
                    </SectionTitle>

                    <FormField
                        name="images"
                        error={errors.images}
                        errorId={errorId("images")}
                        className={
                            errors.images
                                ? "rounded-2xl ring-1 ring-danger/60"
                                : ""
                        }
                    >

                        <ListingImageUploader
                            images={images}
                            onChange={handleImagesChange}
                            disabled={submitting}
                        />

                    </FormField>

                </section>

                {/* ОТРИМАННЯ ТА ДОСТАВКА */}

                <section className="border-t border-border pt-5">

                    <SectionTitle icon={Truck}>
                        Отримання та доставка
                    </SectionTitle>

                    <div className="grid gap-3 sm:grid-cols-2">

                        {deliveryOptions.map(
                            ({ key, label, Icon }) => (
                                <label
                                    key={key}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${form.delivery[key]
                                        ? "border-accent/50 bg-accent-soft"
                                        : "border-border bg-surface hover:bg-hover"
                                        }`}
                                >

                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                                        <Icon size={19} />
                                    </div>

                                    <span className="min-w-0 flex-1 text-sm font-semibold text-secondary">
                                        {label}
                                    </span>

                                    <input
                                        type="checkbox"
                                        checked={form.delivery[key]}
                                        onChange={(event) =>
                                            handleDeliveryChange(
                                                key,
                                                event.target.checked
                                            )
                                        }
                                        className="h-4 w-4 shrink-0 accent-brand"
                                    />

                                </label>
                            )
                        )}

                    </div>

                </section>

                {/* КНОПКА ЗБЕРЕЖЕННЯ */}
                {/* ПОСИЛАННЯ ДЛЯ ЗАМОВЛЕННЯ */}

                <section className="border-t border-border pt-5">

                    <SectionTitle icon={Link2}>
                        Посилання для замовлення
                    </SectionTitle>

                    <div>

                        <label
                            htmlFor="productOrderUrl"
                            className={labelClass}
                        >
                            Посилання на магазин або товар
                        </label>

                        <input
                            {...getFieldProps("orderUrl")}
                            id="productOrderUrl"
                            name="orderUrl"
                            type="url"
                            value={form.orderUrl}
                            onChange={handleChange}
                            maxLength={2048}
                            placeholder="https://..."
                            className={inputClass("orderUrl")}
                        />

                        <FieldError
                            error={errors.orderUrl}
                            id={errorId("orderUrl")}
                        />

                        <p className="mt-2 text-xs leading-5 text-tertiary">
                            Необов'язкове поле. Додайте посилання на сайт,
                            інтернет-магазин, соціальну мережу або сторінку,
                            де покупець може замовити товар.
                        </p>

                    </div>

                </section>
                {isEdit && !adminMode && (
                    <div className="rounded-2xl border border-warning-border bg-warning-soft px-4 py-4">
                        <div className="flex items-start gap-3">
                            <svg
                                className="mt-0.5 h-5 w-5 shrink-0 text-warning"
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

                            <p className="text-sm leading-6 text-warning">
                                Після збереження змін оголошення товару знову
                                отримає статус{" "}
                                <strong>«На перевірці»</strong>.
                                Воно з’явиться на головній
                                сторінці лише після схвалення
                                адміністратором.
                            </p>
                        </div>
                    </div>
                )}
                <div className="border-t border-border pt-5">

                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting && (
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        )}

                        {submitting
                            ? "Збереження товару..."
                            : isEdit
                                ? "Зберегти зміни"
                                : "Надіслати на модерацію"}
                    </button>

                </div>
            </fieldset>

            {submitting && (
                <PartnerListingProgressModal
                    title={
                        isEdit
                            ? "Збереження змін"
                            : "Створення товару"
                    }
                    success={saveSuccess}
                    successTitle={
                        adminMode
                            ? "Товар успішно відредаговано!"
                            : isEdit
                                ? "Зміни надіслано на модерацію!"
                                : "Товар надіслано на модерацію!"
                    }
                    successDescription={
                        adminMode
                            ? "Зміни успішно збережено."
                            : "Оголошення очікує перевірки."
                    }
                />
            )}

        </form>
    );
}