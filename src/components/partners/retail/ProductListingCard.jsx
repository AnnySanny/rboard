import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { auth } from "../../../firebase";

import {
    getSavedCopyFields,
    saveCopyFields,
    buildProductCopy,
    showProductCopyModal,
    PRODUCT_COPY_EVENT,
} from "./productCopyUtils";

import {
    Clock,
    Eye,
    Pencil,
    Trash2,
    Store,
    Truck,
    MapPin,
    Package,
    Mail,
    Tag,
    ShoppingBag,
    ListChecks,
    LoaderCircle,
    ExternalLink,
    Copy,
    Settings2,
} from "lucide-react";

import ListingImageGallery from "../../listings/ListingImageGallery";

const DELIVERY_OPTIONS = [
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

const formatDate = (value, compact = false) => {
    if (!value) return "Дата не вказана";

    const date =
        value?.toDate?.() ||
        (value instanceof Date
            ? value
            : new Date(value));

    if (Number.isNaN(date.getTime())) {
        return "Дата не вказана";
    }

    return compact
        ? date.toLocaleDateString("uk-UA", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        })
        : date.toLocaleString("uk-UA", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
};

const formatPrice = (cents) => {
    if (
        !Number.isSafeInteger(cents) ||
        cents <= 0
    ) {
        return "Не вказано";
    }

    return `${new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(cents / 100)} грн`;
};

const getStatusData = (status) => {
    switch (status) {
        case "approved":
            return {
                label: "Опубліковано",
                className:
                    "border-emerald-100 bg-emerald-50 text-emerald-700",
            };

        case "cancelled":
            return {
                label: "Відхилено",
                className:
                    "border-red-100 bg-red-50 text-red-700",
            };

        default:
            return {
                label: "На перевірці",
                className:
                    "border-amber-100 bg-amber-50 text-amber-700",
            };
    }
};

function InfoItem({ label, value }) {
    return (
        <div className="min-w-0">

            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {label}
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {value || "Не вказано"}
            </p>

        </div>
    );
}
function ActionButtons({
    onEdit,
    onDelete,
    deleting,
    onCopy,
    onCopySettings,
    hasSavedCopyFields,
}) {
    return (
        <div className={`flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:gap-2 ${hasSavedCopyFields
            ? "max-w-[80px]"
            : ""
            }`}>
            {/* Налаштування швидкого копіювання */}

            {hasSavedCopyFields && (
                <button
                    type="button"
                    onClick={onCopySettings}
                    disabled={deleting || !onCopySettings}
                    aria-label="Налаштування копіювання"
                    title="Змінити запам'ятований вибір"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50 sm:h-10 sm:w-10"
                >

                    <Settings2 size={17} />

                </button>
            )}

            {/* Копіювання товару */}

            <button
                type="button"
                onClick={onCopy}
                disabled={deleting || !onCopy}
                aria-label="Копіювати дані товару"
                title={
                    hasSavedCopyFields
                        ? "Швидко копіювати товар"
                        : "Обрати дані для копіювання"
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100 disabled:opacity-50 sm:h-10 sm:w-10"
            >

                <Copy size={17} />

            </button>
            <button
                type="button"
                onClick={onEdit}
                disabled={deleting || !onEdit}
                aria-label="Редагувати товар"
                title={
                    onEdit
                        ? "Редагувати товар"
                        : "Редагування поки недоступне"
                }
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:w-10"
            >
                <Pencil size={18} />
            </button>

            <button
                type="button"
                onClick={onDelete}
                disabled={deleting || !onDelete}
                aria-label="Видалити товар"
                title="Видалити товар"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-500 transition hover:bg-red-100 disabled:opacity-50 sm:h-10 sm:w-10"
            >
                {deleting ? (
                    <LoaderCircle
                        size={18}
                        className="animate-spin"
                    />
                ) : (
                    <Trash2 size={18} />
                )}
            </button>

        </div>
    );
}

export default function ProductListingCard({
    listing,
    deleting = false,
    onDelete,
    onEdit,
}) {
    const [expandedDescription, setExpandedDescription] =
        useState(false);

    const [expandedAttributes, setExpandedAttributes] =
        useState(false);

    const [hasDescriptionOverflow, setHasDescriptionOverflow] =
        useState(false);

    const descriptionRef = useRef(null);

    useEffect(() => {
        const element = descriptionRef.current;

        if (!element || expandedDescription) return;

        const checkOverflow = () => {
            setHasDescriptionOverflow(
                element.scrollHeight > element.clientHeight
            );
        };

        checkOverflow();

        const observer = new ResizeObserver(checkOverflow);

        observer.observe(element);

        return () => observer.disconnect();
    }, [listing?.comment, expandedDescription]);

    const navigate = useNavigate();

    const copyUid = auth.currentUser?.uid || "";

    const [savedCopyFields, setSavedCopyFields] =
        useState(() => getSavedCopyFields(copyUid));

    // Синхронізація налаштувань між картками

    useEffect(() => {
        const syncCopyFields = () => {
            setSavedCopyFields(
                getSavedCopyFields(copyUid)
            );
        };

        syncCopyFields();

        window.addEventListener(
            PRODUCT_COPY_EVENT,
            syncCopyFields
        );

        window.addEventListener(
            "storage",
            syncCopyFields
        );

        return () => {
            window.removeEventListener(
                PRODUCT_COPY_EVENT,
                syncCopyFields
            );

            window.removeEventListener(
                "storage",
                syncCopyFields
            );
        };

    }, [copyUid]);

    if (!listing) return null;

    // Відкриття форми створення з вибраними даними

    const openCopiedProduct = (fields) => {
        if (!copyUid || !fields?.length) return;

        navigate("/user/partner/create/retail", {
            state: {
                productCopy: {
                    uid: copyUid,

                    data: buildProductCopy(
                        listing,
                        fields
                    ),
                },
            },
        });
    };

    // Копіювання даних товару

    const handleCopyProduct = async () => {
        if (!copyUid || deleting) return;

        const saved = getSavedCopyFields(copyUid);

        // Якщо вибір вже запам'ятовано,
        // одразу відкриваємо форму створення

        if (saved?.length > 0) {
            openCopiedProduct(saved);
            return;
        }

        // Перший запуск — показуємо модалку

        const result = await showProductCopyModal();

        if (!result) return;

        const savedSuccessfully = saveCopyFields(
            copyUid,
            result.fields,
            result.remember
        );

        if (result.remember && !savedSuccessfully) {
            await Swal.fire({
                icon: "warning",
                title: "Не вдалося запам'ятати вибір",
                text: "Дані товару все одно буде скопійовано.",
                confirmButtonColor: "#2563eb",
            });
        }

        openCopiedProduct(result.fields);
    };

    // Зміна запам'ятованих налаштувань

    const handleCopySettings = async () => {
        if (!copyUid || deleting) return;

        const result = await showProductCopyModal({
            savedFields: getSavedCopyFields(copyUid),
            settingsMode: true,
        });

        if (!result) return;

        const savedSuccessfully = saveCopyFields(
            copyUid,
            result.fields,
            result.remember
        );

        if (!savedSuccessfully) {
            await Swal.fire({
                icon: "warning",
                title: "Не вдалося зберегти налаштування",
                confirmButtonColor: "#2563eb",
            });

            return;
        }

        Swal.fire({
            toast: true,
            position: "top-end",
            icon: "success",

            title: result.remember
                ? "Налаштування копіювання збережено"
                : "Швидке копіювання вимкнено",

            showConfirmButton: false,
            timer: 2000,
        });
    };

    const product = listing.product || {};
    const orderUrl = (() => {
        try {
            const url = new URL(product.orderUrl || "");

            return ["https:", "http:"].includes(url.protocol) &&
                url.hostname &&
                !url.username &&
                !url.password
                ? url.href
                : null;

        } catch {
            return null;
        }
    })();
    const status = getStatusData(listing.status);

    const retailPriceCents = product.retailPriceCents;

    const discountPercent = product.discountPercent;

    const validRetailPrice =
        Number.isSafeInteger(retailPriceCents) &&
        retailPriceCents > 0;

    const calculatedPrice =
        validRetailPrice &&
            Number.isInteger(discountPercent) &&
            discountPercent > 0 &&
            discountPercent < 100
            ? Math.round(
                retailPriceCents *
                (100 - discountPercent) / 100
            )
            : null;

    const hasDiscount =
        calculatedPrice !== null &&
        calculatedPrice > 0 &&
        calculatedPrice < retailPriceCents;

    const finalPriceCents = hasDiscount
        ? calculatedPrice
        : retailPriceCents;

    const hasWholesalePrice =
        Number.isSafeInteger(product.wholesalePriceCents) &&
        product.wholesalePriceCents > 0;

    const condition =
        product.condition === "new"
            ? "Новий"
            : product.condition === "used"
                ? "Вживаний"
                : null;

    const cityName =
        typeof listing.city === "string"
            ? listing.city
            : listing.city?.name ||
            listing.city?.label ||
            "";

    const attributes = Array.isArray(product.attributes)
        ? product.attributes
            .filter(
                (item) =>
                    typeof item?.name === "string" &&
                    typeof item?.value === "string"
            )
            .slice(0, 10)
        : [];

    const deliveryMethods = DELIVERY_OPTIONS.filter(
        (item) =>
            product.delivery?.[item.key] === true
    );

    const description =
        typeof listing.comment === "string"
            ? listing.comment
            : "";

    const images = Array.isArray(listing.images)
        ? listing.images
        : [];

    return (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6">

            {/* Верхня частина картки */}

            <div className="flex items-start justify-between gap-3">

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">

                        {/* Категорія оголошення */}

                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 sm:text-xs">
                            Продаж
                        </span>

                        {/* Категорія товару */}

                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 sm:text-xs">

                            <ShoppingBag size={13} />

                            {typeof product.categoryName === "string"
                                ? product.categoryName
                                : "Товар"}
                        </span>

                        {/* Статус оголошення */}

                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold sm:text-xs ${status.className}`}>
                            {status.label}
                        </span>

                        {/* Акція */}

                        {hasDiscount && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-red-100 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 sm:text-xs">

                                <Tag size={13} />

                                Акція -{discountPercent}%

                            </span>
                        )}

                    </div>

                    {/* Дата, перегляди та термін дії */}

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">

                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">

                            <Clock size={14} />

                            <span className="sm:hidden">
                                {formatDate(listing.createdAt, true)}
                            </span>

                            <span className="hidden sm:inline">
                                {formatDate(listing.createdAt)}
                            </span>

                        </span>

                        {listing.status === "approved" &&
                            listing.expiresAt && (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">

                                    <Clock size={13} />

                                    До {formatDate(listing.expiresAt, true)}

                                </span>
                            )}

                        <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600">

                            <Eye size={16} />

                            {Number(listing.views) || 0}

                        </span>

                    </div>

                </div>

                <ActionButtons
                    onEdit={onEdit}
                    onDelete={onDelete}
                    deleting={deleting}
                    onCopy={copyUid ? handleCopyProduct : undefined}
                    onCopySettings={copyUid ? handleCopySettings : undefined}
                    hasSavedCopyFields={Boolean(savedCopyFields?.length)}
                />

            </div>

            {/* Назва товару */}

            {/* Назва товару та ціни */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                {/* Назва товару */}

                <h2 className="min-w-0 flex-1 break-words text-xl font-black leading-snug text-slate-950 sm:text-2xl">
                    {listing.title || "Без назви"}
                </h2>

                {/* Ціни */}

                <div className="flex w-full shrink-0 flex-wrap items-stretch gap-2 sm:w-auto">

                    {/* Роздрібна ціна */}

                    <div className={`min-w-0 rounded-xl border px-3 py-2 ${hasDiscount
                        ? "border-red-100 bg-red-50/50"
                        : "border-slate-100 bg-slate-50"
                        }`}>

                        <p className="text-[11px] font-semibold text-slate-500">
                            Роздрібна ціна
                        </p>

                        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">

                            <span className={`text-lg font-black ${hasDiscount
                                ? "text-red-600"
                                : "text-slate-950"
                                }`}>
                                {formatPrice(finalPriceCents)}
                            </span>

                            {hasDiscount && (
                                <>
                                    <span className="text-xs font-medium text-slate-400 line-through">
                                        {formatPrice(retailPriceCents)}
                                    </span>

                                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                                        -{discountPercent}%
                                    </span>
                                </>
                            )}

                        </div>

                    </div>

                    {/* Оптова ціна */}

                    {hasWholesalePrice && (
                        <div className="min-w-0 rounded-xl border border-blue-100 bg-blue-50/50 px-3 py-2">

                            <p className="text-[11px] font-semibold text-slate-500">
                                Оптова ціна
                            </p>

                            <p className="mt-0.5 text-lg font-black text-blue-600">
                                {formatPrice(product.wholesalePriceCents)}
                            </p>

                        </div>
                    )}

                </div>

            </div>
            {/* Основна інформація */}

            <div className="mt-5 grid grid-cols-2 items-start gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:gap-x-6 lg:gap-y-3">

                <InfoItem
                    label="Автор"
                    value={listing.authorName}
                />

                <InfoItem
                    label="Контакти"
                    value={
                        listing.contactOriginal ||
                        listing.contact ||
                        "Не вказано"
                    }
                />

                <InfoItem
                    label="Місце"
                    value={cityName}
                />

                {condition && (
                    <InfoItem
                        label="Стан товару"
                        value={condition}
                    />
                )}

                {/* Отримання та доставка */}

                {deliveryMethods.length > 0 && (
                    <div className="col-span-2 min-w-0 lg:flex-1">

                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Отримання та доставка
                        </p>

                        <div className="mt-1.5 flex flex-wrap gap-1">

                            {deliveryMethods.map(({ key, label, Icon }) => (
                                <span
                                    key={key}
                                    className="inline-flex items-center gap-1 rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700"
                                >
                                    <Icon size={12} />

                                    {label}
                                </span>
                            ))}

                        </div>

                    </div>
                )}

                {/* Посилання для замовлення */}

                {orderUrl && (
                    <div className="min-w-0">

                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                            Замовлення
                        </p>

                        <a
                            href={orderUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            title={orderUrl}
                            className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition hover:text-blue-700 hover:underline"
                        >
                            Відкрити сайт

                            <ExternalLink size={13} />
                        </a>

                    </div>
                )}

            </div>

            {/* Характеристики */}

            {attributes.length > 0 && (
                <section className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">

                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">

                        <ListChecks
                            size={17}
                            className="text-blue-600"
                        />

                        Характеристики товару

                    </h3>

                    <div className="mt-3 grid gap-x-6 sm:grid-cols-2">

                        {(expandedAttributes
                            ? attributes
                            : attributes.slice(0, 2)
                        ).map((attribute, index) => (
                            <div
                                key={index}
                                className="flex min-w-0 items-start justify-between gap-3 border-b border-slate-200/70 py-2.5"
                            >

                                <span className="min-w-0 flex-1 break-words text-xs font-medium text-slate-500 sm:text-sm">
                                    {attribute.name}
                                </span>

                                <span className="min-w-0 flex-1 break-words text-right text-xs font-semibold text-slate-800 sm:text-sm">
                                    {attribute.value}
                                </span>

                            </div>
                        ))}

                    </div>

                    {attributes.length > 2 && (
                        <button
                            type="button"
                            aria-expanded={expandedAttributes}
                            onClick={() =>
                                setExpandedAttributes(
                                    (previous) => !previous
                                )
                            }
                            className="mt-3 inline-flex items-center text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                        >
                            {expandedAttributes
                                ? "Згорнути ↑"
                                : `Показати всі характеристики (${attributes.length}) ↓`}
                        </button>
                    )}

                </section>
            )}




            {/* Опис товару */}

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">

                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Опис
                </p>

                <p
                    ref={descriptionRef}
                    className={`mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-700 ${expandedDescription
                        ? ""
                        : "line-clamp-2"
                        }`}
                >
                    {description || "Опис не вказано"}
                </p>

                {(hasDescriptionOverflow || expandedDescription) && (
                    <button
                        type="button"
                        aria-expanded={expandedDescription}
                        onClick={() =>
                            setExpandedDescription(
                                (previous) => !previous
                            )
                        }
                        className="mt-2 inline-flex items-center text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                    >
                        {expandedDescription
                            ? "Згорнути ↑"
                            : "Детальніше ↓"}
                    </button>
                )}

            </div>

            {/* Фотографії */}

            <ListingImageGallery
                images={images}
            />

        </article>
    );
}