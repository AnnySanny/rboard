
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    House,
    Mountain,
    MapPin,
    Wallet,
    Phone,
    Images,
    Video,
} from "lucide-react";
import Swal from "sweetalert2";
import {
    doc,
    updateDoc,
    serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../../../../firebase";
import {
    invalidateHomeListingsCache,
    invalidateHomeListingCache,
} from "../../../../utils/cache/homeListingsCache";
import CityAutocomplete from "../../../listings/forms/CityAutocomplete";
import ListingImageUploader from "../../../listings/media/ListingImageUploader";
import FacebookVideoPreview from "../video/FacebookVideoPreview";
import { timecodeToSeconds } from "../video/VideoTimecodes";
import { normalizeContactValue } from "../../../../utils/listings/contactUtils";
import { buildListingSearchTokens } from "../../../../utils/listings/listingSearch";
const Toast = Swal.mixin({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 6000,
    timerProgressBar: true,
});

const CLOUDINARY_CLOUD_NAME = "djjhf64uc";
const CLOUDINARY_UPLOAD_PRESET = "user_photos";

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
            "Не вдалося завантажити фотографію."
        );
    }

    return {
        imageUrl: data.secure_url,
        imagePublicId: data.public_id,
    };
};

const isPositiveNumber = (value) =>
    String(value).trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;

const isValidPhone = (value) => {
    const phone = value.replace(/\D/g, "");

    return /^(380\d{9}|0\d{9})$/.test(phone);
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

const createInitialForm = () => ({
    title: "",
    propertyType: "house",

    city: null,
    street: "",

    buildingArea: "",
    landArea: "",
    floors: "",

    price: "",
    currency: "USD",
    priceMode: "total",
    negotiable: false,

    contact: "",
    secondContact: "",

    hasVideoReview: false,
    videoUrl: "",
    videoTimecodes: [],
});
const secondsToTimecode = (value) => {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = seconds % 60;

    const pad = (number) => String(number).padStart(2, "0");

    return hours > 0
        ? `${pad(hours)}:${pad(minutes)}:${pad(remaining)}`
        : `${pad(minutes)}:${pad(remaining)}`;
};
const inputClass =
    "w-full min-w-0 rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/20";

function SectionTitle({ icon: Icon, children }) {
    return (
        <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-primary">
            <Icon size={18} className="text-accent" />
            {children}
        </h2>
    );
}


export default function AdminRealEstateEditForm({ listing }) {
    const navigate = useNavigate();

    const [form, setForm] = useState(createInitialForm);
    const [images, setImages] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    // Підставляємо збережені дані оголошення
    useEffect(() => {
        if (!listing) return;

        const realEstate = listing.realEstate || {};
        const video = realEstate.video;

        setForm({
            title: listing.title || "",
            propertyType: realEstate.propertyType || "house",

            city: listing.city || null,
            street: listing.street || "",

            buildingArea:
                realEstate.buildingArea != null
                    ? String(realEstate.buildingArea)
                    : "",

            landArea:
                realEstate.landArea != null
                    ? String(realEstate.landArea)
                    : "",

            floors:
                realEstate.floors != null
                    ? String(realEstate.floors)
                    : "",

            price:
                realEstate.price != null
                    ? String(realEstate.price)
                    : "",

            currency: realEstate.currency || "USD",
            priceMode: realEstate.priceMode || "total",
            negotiable: realEstate.negotiable === true,

            contact:
                listing.contactOriginal ||
                listing.contact ||
                "",

            secondContact: realEstate.secondContact || "",

            hasVideoReview: Boolean(video?.url),
            videoUrl: video?.url || "",

            videoTimecodes: Array.isArray(video?.timecodes)
                ? video.timecodes.map((item, index) => ({
                    id: item.id || `saved-${index}`,
                    time: secondsToTimecode(item.seconds),
                    title: item.title || "",
                    rotation: item.rotation || "none",
                }))
                : [],
        });

        // Старі фотографії вже завантажені в Cloudinary
        setImages(
            Array.isArray(listing.images)
                ? listing.images
                    .filter((image) => image?.imageUrl)
                    .map((image, index) => ({
                        ...image,
                        id: `existing-${index}`,
                        previewUrl: image.imageUrl,
                        isExisting: true,
                    }))
                : []
        );
    }, [listing]);

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        updateField(
            name,
            type === "checkbox" ? checked : value
        );
    };

    const handlePropertyTypeChange = (propertyType) => {
        setForm((previous) => ({
            ...previous,
            propertyType,
            buildingArea: "",
            landArea: "",
            floors: "",
            priceMode: "total",
        }));
    };

    const validateForm = () => {
        const errors = [];

        // Назва
        if (form.title.trim().length < 5) {
            errors.push(
                "Назва оголошення повинна містити щонайменше 5 символів."
            );
        }

        // Тип нерухомості
        if (!["house", "land"].includes(form.propertyType)) {
            errors.push("Оберіть тип нерухомості.");
        }

        // Населений пункт
        if (!form.city?.name?.trim()) {
            errors.push("Оберіть населений пункт зі списку.");
        }

        // Характеристики будинку
        if (form.propertyType === "house") {
            if (!isPositiveNumber(form.buildingArea)) {
                errors.push("Вкажіть коректну площу будинку.");
            }

            if (
                form.floors !== "" &&
                (
                    !Number.isInteger(Number(form.floors)) ||
                    Number(form.floors) < 1
                )
            ) {
                errors.push("Кількість поверхів має бути цілим числом від 1.");
            }

            if (
                form.landArea !== "" &&
                !isPositiveNumber(form.landArea)
            ) {
                errors.push("Площа земельної ділянки має бути більшою за 0.");
            }
        }

        // Характеристики земельної ділянки
        if (form.propertyType === "land") {
            if (!isPositiveNumber(form.landArea)) {
                errors.push("Вкажіть коректну площу земельної ділянки.");
            }

            if (!["total", "per_sotka"].includes(form.priceMode)) {
                errors.push("Оберіть тип ціни земельної ділянки.");
            }
        }

        // Ціна та валюта
        if (!isPositiveNumber(form.price)) {
            errors.push("Вкажіть коректну ціну, більшу за 0.");
        }

        if (!["USD", "EUR", "UAH"].includes(form.currency)) {
            errors.push("Оберіть валюту.");
        }

        // Контактні телефони
        const contact = form.contact.trim();
        const secondContact = form.secondContact.trim();

        if (!contact && !secondContact) {
            errors.push("Вкажіть хоча б один контактний номер.");
        }

        if (contact && !isValidPhone(contact)) {
            errors.push("Основний номер телефону має неправильний формат.");
        }

        if (secondContact && !isValidPhone(secondContact)) {
            errors.push("Другий номер телефону має неправильний формат.");
        }

        if (
            contact &&
            secondContact &&
            isValidPhone(contact) &&
            isValidPhone(secondContact)
        ) {
            const normalizePhone = (phone) => {
                const digits = phone.replace(/\D/g, "");
                return digits.startsWith("0")
                    ? `38${digits}`
                    : digits;
            };

            if (
                normalizePhone(contact) ===
                normalizePhone(secondContact)
            ) {
                errors.push("Контактні номери не повинні дублюватися.");
            }
        }

        // Обов'язково хоча б одне: фото або відео
        if (
            images.length === 0 &&
            !(
                form.hasVideoReview &&
                isValidFacebookUrl(form.videoUrl)
            )
        ) {
            errors.push(
                "Додайте хоча б одну фотографію або Facebook-відео."
            );
        }

        // Відеоогляд
        if (form.hasVideoReview) {
            if (!isValidFacebookUrl(form.videoUrl)) {
                errors.push(
                    "Вкажіть коректне HTTPS-посилання на Facebook-відео."
                );
            }

            // Таймкоди необов'язкові,
            // але якщо додані — перевіряємо всі
            const usedSeconds = new Set();

            form.videoTimecodes.forEach((item, index) => {
                const seconds = timecodeToSeconds(item.time);

                if (seconds === null) {
                    errors.push(
                        `Таймкод №${index + 1}: неправильний формат часу.`
                    );
                }

                if (!item.title?.trim()) {
                    errors.push(
                        `Таймкод №${index + 1}: вкажіть назву фрагмента.`
                    );
                }

                if (seconds !== null) {
                    if (usedSeconds.has(seconds)) {
                        errors.push(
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
                    errors.push(
                        `Таймкод №${index + 1}: некоректний поворот відео.`
                    );
                }
            });
        }

        // Показуємо всі помилки одним Toast
        if (errors.length > 0) {
            Toast.fire({
                icon: "warning",
                title: "Перевірте оголошення",
                timer: 8000,
                html: `
                <div style="text-align:left; font-size:13px; line-height:1.6;">
                    ${errors.map((error) => `
                        <div style="margin-bottom:5px;">
                            • ${error}
                        </div>
                    `).join("")}
                </div>
            `,
            });

            return false;
        }

        return true;
    };




    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting || !validateForm()) {
            return;
        }

        const user = auth.currentUser;

        if (!user || !listing?.id) {
            Toast.fire({
                icon: "error",
                title: "Немає доступу до редагування оголошення.",
            });
            return;
        }

        if (
            listing.listingKind !== "partner" ||
            listing.partnerType !== "real_estate"
        ) {
            Toast.fire({
                icon: "error",
                title: "Некоректний тип оголошення.",
            });
            return;
        }

        setSubmitting(true);

        try {
            // Зберігаємо старі фото та завантажуємо тільки нові
            const uploadedImages = await Promise.all(
                images.map(async (image) => {
                    if (image.isExisting) {
                        return {
                            imageUrl: image.imageUrl,
                            imagePublicId: image.imagePublicId || "",
                        };
                    }

                    if (!image.file) {
                        throw new Error(
                            "Не вдалося визначити файл фотографії."
                        );
                    }

                    return uploadToCloudinary(image.file);
                })
            );

            const contact =
                form.contact.trim() ||
                form.secondContact.trim();

            const secondContact =
                form.contact.trim() &&
                    form.secondContact.trim()
                    ? normalizeContactValue(form.secondContact)
                    : "";

            // Відео та таймкоди
            const video = form.hasVideoReview
                ? {
                    provider: "facebook",
                    url: form.videoUrl.trim(),
                    timecodes: form.videoTimecodes
                        .map((item) => ({
                            seconds: timecodeToSeconds(item.time),
                            title: item.title.trim(),
                            rotation: item.rotation || "none",
                        }))
                        .sort((a, b) => a.seconds - b.seconds),
                }
                : null;

            const city = {
                id: form.city?.id ?? null,
                name: form.city?.name?.trim() || "",
                region: form.city?.region?.trim() || "",
                district: form.city?.district?.trim() || "",
                latitude: form.city?.latitude ?? null,
                longitude: form.city?.longitude ?? null,
            };

            const title = form.title.trim();

            await updateDoc(
                doc(db, "listings", listing.id),
                {
                    title,
                    city,
                    street: form.street.trim(),

                    contact: normalizeContactValue(contact),
                    contactOriginal: contact,

                    images: uploadedImages,

                    // Оновлюємо тільки потрібні поля нерухомості
                    "realEstate.propertyType": form.propertyType,

                    "realEstate.buildingArea":
                        form.propertyType === "house"
                            ? Number(form.buildingArea)
                            : null,

                    "realEstate.landArea":
                        form.landArea !== ""
                            ? Number(form.landArea)
                            : null,

                    "realEstate.floors":
                        form.propertyType === "house" &&
                            form.floors !== ""
                            ? Number(form.floors)
                            : null,

                    "realEstate.price": Number(form.price),
                    "realEstate.currency": form.currency,

                    "realEstate.priceMode":
                        form.propertyType === "land"
                            ? form.priceMode
                            : "total",

                    "realEstate.negotiable": form.negotiable,
                    "realEstate.secondContact": secondContact,
                    "realEstate.video": video,

                    // Оновлюємо пошукові токени активного оголошення
                    ...(listing.status === "approved"
                        ? {
                            searchTokens: buildListingSearchTokens({
                                ...listing,
                                title,
                                city,
                                street: form.street.trim(),
                            }),
                        }
                        : {}),

                    // Оновлюється тільки дата редагування
                    updatedAt: serverTimestamp(),
                }
            );

            // Очищення кешу власних оголошень партнера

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

            if (listing.status === "approved") {
                invalidateHomeListingsCache();
            } else {
                invalidateHomeListingCache(listing.id);
            }

            // Звільняємо тимчасові URL нових фото
            images.forEach((image) => {
                if (
                    !image.isExisting &&
                    image.previewUrl?.startsWith("blob:")
                ) {
                    URL.revokeObjectURL(image.previewUrl);
                }
            });

            Toast.fire({
                icon: "success",
                title: "Оголошення оновлено!",
                text: "Зміни успішно збережено.",
                timer: 3000,
            });

            navigate("/dashboard/listings");

        } catch (error) {
            console.error(
                "Помилка адміністративного редагування:",
                error
            );

            Toast.fire({
                icon: "error",
                title: "Не вдалося зберегти зміни",
                text:
                    error.code === "permission-denied"
                        ? "Недостатньо прав для редагування оголошення."
                        : error.message ||
                        "Сталася помилка під час збереження.",
                timer: 7000,
            });

        } finally {
            setSubmitting(false);
        }
    };


    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-6"
            noValidate
        >
            {/* ТИП НЕРУХОМОСТІ */}
            <section>
                <SectionTitle icon={House}>
                    Тип нерухомості
                </SectionTitle>

                <div className="grid grid-cols-2 gap-3">
                    {[
                        {
                            value: "house",
                            label: "Будинок",
                            Icon: House,
                        },
                        {
                            value: "land",
                            label: "Земельна ділянка",
                            Icon: Mountain,
                        },
                    ].map(({ value, label, Icon }) => {
                        const selected = form.propertyType === value;

                        return (
                            <label
                                key={value}
                                className="cursor-pointer"
                            >
                                <input
                                    type="radio"
                                    name="propertyType"
                                    value={value}
                                    checked={selected}
                                    onChange={() =>
                                        handlePropertyTypeChange(value)
                                    }
                                    className="peer sr-only"
                                />

                                <div
                                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition peer-focus-visible:ring-4 peer-focus-visible:ring-accent/20 ${selected
                                        ? "border-accent bg-accent-soft text-accent"
                                        : "border-border bg-surface text-secondary hover:bg-hover"
                                        }`}
                                >
                                    <Icon size={19} />
                                    <span>{label}</span>
                                </div>
                            </label>
                        );
                    })}
                </div>
            </section>

            {/* НАЗВА ТА АДРЕСА */}
            <section className="border-t border-border pt-5">
                <SectionTitle icon={MapPin}>
                    Основна інформація
                </SectionTitle>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <label
                            htmlFor="realEstateTitle"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Назва оголошення *
                        </label>

                        <input
                            id="realEstateTitle"
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            maxLength={120}
                            placeholder={
                                form.propertyType === "house"
                                    ? "Продається будинок у Рахові"
                                    : "Земельна ділянка на Драгобраті"
                            }
                            className={inputClass}
                        />
                    </div>

                    <div className="min-w-0">
                        <CityAutocomplete
                            value={form.city}
                            onChange={(city) =>
                                updateField("city", city)
                            }
                        />
                    </div>

                    <div className="min-w-0">
                        <label
                            htmlFor="realEstateStreet"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Вулиця та номер
                            <span className="ml-1 text-xs font-normal text-tertiary">
                                необов'язково
                            </span>
                        </label>

                        <input
                            id="realEstateStreet"
                            name="street"
                            value={form.street}
                            onChange={handleChange}
                            maxLength={120}
                            placeholder="вул. Перемоги, 13"
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            {/* ХАРАКТЕРИСТИКИ */}
            <section className="border-t border-border pt-5">
                <SectionTitle icon={House}>
                    Характеристики
                </SectionTitle>

                {form.propertyType === "house" ? (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <div>
                            <label
                                htmlFor="buildingArea"
                                className="mb-1.5 block text-sm font-semibold text-secondary"
                            >
                                Площа будинку, м² *
                            </label>

                            <input
                                id="buildingArea"
                                name="buildingArea"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.buildingArea}
                                onChange={handleChange}
                                placeholder="55"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="floors"
                                className="mb-1.5 block text-sm font-semibold text-secondary"
                            >
                                Поверхів
                            </label>

                            <input
                                id="floors"
                                name="floors"
                                type="number"
                                min="1"
                                step="1"
                                value={form.floors}
                                onChange={handleChange}
                                placeholder="1"
                                className={inputClass}
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label
                                htmlFor="houseLandArea"
                                className="mb-1.5 block text-sm font-semibold text-secondary"
                            >
                                Ділянка, сотки
                            </label>

                            <input
                                id="houseLandArea"
                                name="landArea"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.landArea}
                                onChange={handleChange}
                                placeholder="20"
                                className={inputClass}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="max-w-sm">
                        <label
                            htmlFor="landArea"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Площа земельної ділянки, сотки *
                        </label>

                        <input
                            id="landArea"
                            name="landArea"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={form.landArea}
                            onChange={handleChange}
                            placeholder="10"
                            className={inputClass}
                        />

                        <p className="mt-1.5 text-xs text-tertiary">
                            1 сотка = 0,01 га
                        </p>
                    </div>
                )}
            </section>

            {/* ЦІНА */}
            <section className="border-t border-border pt-5">
                <SectionTitle icon={Wallet}>
                    Вартість об'єкта
                </SectionTitle>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div className="col-span-2 sm:col-span-1">
                        <label
                            htmlFor="realEstatePrice"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Ціна *
                        </label>

                        <input
                            id="realEstatePrice"
                            name="price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={handleChange}
                            placeholder="17000"
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="currency"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Валюта
                        </label>

                        <select
                            id="currency"
                            name="currency"
                            value={form.currency}
                            onChange={handleChange}
                            className={inputClass}
                        >
                            <option value="USD">$ — Долари</option>
                            <option value="UAH">₴ — Гривні</option>
                            <option value="EUR">€ — Євро</option>
                        </select>
                    </div>

                    {form.propertyType === "land" && (
                        <div>
                            <label
                                htmlFor="priceMode"
                                className="mb-1.5 block text-sm font-semibold text-secondary"
                            >
                                Тип ціни
                            </label>

                            <select
                                id="priceMode"
                                name="priceMode"
                                value={form.priceMode}
                                onChange={handleChange}
                                className={inputClass}
                            >
                                <option value="total">За всю ділянку</option>
                                <option value="per_sotka">За 1 сотку</option>
                            </select>
                        </div>
                    )}
                </div>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5">
                    <input
                        type="checkbox"
                        name="negotiable"
                        checked={form.negotiable}
                        onChange={handleChange}
                        className="h-4 w-4 rounded border-border-strong accent-brand"
                    />

                    <span className="text-sm font-medium text-secondary">
                        Можливий торг
                    </span>
                </label>
            </section>

            {/* КОНТАКТИ */}
            <section className="border-t border-border pt-5">
                <SectionTitle icon={Phone}>
                    Контактні телефони
                </SectionTitle>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="realEstateContact"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Основний номер *
                        </label>

                        <input
                            id="realEstateContact"
                            name="contact"
                            type="tel"
                            value={form.contact}
                            onChange={handleChange}
                            placeholder="+380..."
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="secondContact"
                            className="mb-1.5 block text-sm font-semibold text-secondary"
                        >
                            Другий номер
                            <span className="ml-1 text-xs font-normal text-tertiary">
                                необов'язково
                            </span>
                        </label>

                        <input
                            id="secondContact"
                            name="secondContact"
                            type="tel"
                            value={form.secondContact}
                            onChange={handleChange}
                            placeholder="+380..."
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            {/* ФОТО */}
            <section className="border-t border-border pt-5">
                <SectionTitle icon={Images}>
                    Фотографії
                </SectionTitle>

                <ListingImageUploader
                    images={images}
                    onChange={setImages}
                    disabled={false}
                />
            </section>

            {/* ВІДЕООГЛЯД */}
            <section className="border-t border-border pt-5">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-muted p-4 transition hover:border-accent-border">
                    <span className="flex items-center gap-3">
                        <Video
                            size={21}
                            className="shrink-0 text-accent"
                        />

                        <span>
                            <span className="block text-sm font-bold text-primary">
                                Є відеоогляд
                            </span>

                            <span className="mt-0.5 block text-xs text-tertiary">
                                Додати відео об'єкта
                            </span>
                        </span>
                    </span>

                    <input
                        type="checkbox"
                        name="hasVideoReview"
                        checked={form.hasVideoReview}
                        onChange={handleChange}
                        className="h-5 w-5 shrink-0 accent-brand"
                    />
                </label>

                {form.hasVideoReview && (
                    <div className="mt-4">
                        <FacebookVideoPreview
                            value={form.videoUrl}
                            onChange={(url) =>
                                updateField("videoUrl", url)
                            }
                            timecodes={form.videoTimecodes}
                            onTimecodesChange={(timecodes) =>
                                updateField("videoTimecodes", timecodes)
                            }
                        />
                    </div>
                )}
            </section>
            <div className="border-t border-border pt-5">
                <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting
                        ? "Збереження змін..."
                        : "Зберегти зміни"}
                </button>
            </div>
        </form>
    );
}
