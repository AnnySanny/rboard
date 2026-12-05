import FavoriteButton from "../../../listings/actions/FavoriteButton";

import {
    ShoppingBag,
    Handshake,
    MapPin,
    ArrowRight,
    Clock3,
    Eye,
    ImageOff,
    Package,
    Tag,
} from "lucide-react";

const numberFormatter = new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: 2,
});

const validPrice = (value) =>
    Number.isSafeInteger(value) && value > 0;

const formatPrice = (cents) =>
    validPrice(cents)
        ? `${numberFormatter.format(cents / 100)} грн`
        : "Ціна не вказана";

const formatDate = (value) => {
    if (!value) return "Дата не вказана";

    const date =
        value?.toDate?.() ||
        (value instanceof Date
            ? value
            : new Date(value));

    if (Number.isNaN(date.getTime())) {
        return "Дата не вказана";
    }

    return date.toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

export const getProductPricing = (listing) => {
    const product = listing?.product || {};

    const retailPriceCents =
        validPrice(product.retailPriceCents)
            ? product.retailPriceCents
            : null;

    const discountPercent = product.discountPercent;

    const discountedCents =
        retailPriceCents !== null &&
            Number.isInteger(discountPercent) &&
            discountPercent > 0 &&
            discountPercent < 100
            ? Math.round(
                retailPriceCents *
                (100 - discountPercent) / 100
            )
            : null;

    const hasDiscount =
        discountedCents !== null &&
        discountedCents > 0 &&
        discountedCents < retailPriceCents;

    return {
        retailPriceCents,

        discountPercent,

        hasDiscount,

        finalPriceCents: hasDiscount
            ? discountedCents
            : retailPriceCents,

        wholesalePriceCents:
            validPrice(product.wholesalePriceCents)
                ? product.wholesalePriceCents
                : null,
    };
};

export default function ProductCard({
    listing,
    onClick,
    canSeeFavorites = false,
    viewMode = "grid",
    compact = false,
}) {
    if (!listing) return null;
    const isList = !compact && viewMode === "list";
    const product = listing.product || {};

    const {
        retailPriceCents,
        discountPercent,
        hasDiscount,
        finalPriceCents,
        wholesalePriceCents,
    } = getProductPricing(listing);

    const images = Array.isArray(listing.images)
        ? listing.images
        : [];

    const firstImage = images
        .map((image) =>
            typeof image === "string"
                ? image
                : image?.imageUrl
        )
        .find(
            (url) =>
                typeof url === "string" &&
                url.trim()
        );

    const city =
        typeof listing.city === "string"
            ? listing.city
            : listing.city?.name || "";

    const condition =
        product.condition === "new"
            ? "Новий"
            : product.condition === "used"
                ? "Вживаний"
                : null;

    const categoryName =
        typeof product.categoryName === "string" &&
            product.categoryName.trim()
            ? product.categoryName
            : "Товар";

    const views = Math.max(
        0,
        Number(listing.views) || 0
    );

    const isClickable =
        typeof onClick === "function";

    const Container = isClickable
        ? "button"
        : "article";

    return (
        <div className="relative h-full min-w-0">

            <Container
                {...(isClickable ? { type: "button" } : {})}
                onClick={
                    isClickable
                        ? () => onClick(listing)
                        : undefined
                }
                className={`group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition duration-300 ${compact
                    ? "min-h-[185px] p-3 sm:min-h-[195px] sm:p-4"
                    : isList
                        ? "min-h-[180px] p-5 sm:p-6"
                        : "min-h-[230px] p-5"
                    } ${isClickable
                        ? "cursor-pointer hover:-translate-y-1 hover:border-amber-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-100"
                        : ""
                    }`}
            >

                {/* Декоративний фон */}

                <div className="pointer-events-none absolute right-0 top-0 h-20 w-20 rounded-bl-full bg-blue-50 transition-colors duration-300 group-hover:bg-amber-100 sm:h-24 sm:w-24" />

                <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">

                    {/* Партнер, тип, дата та перегляди */}

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">

                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 sm:px-2.5 sm:py-1 sm:text-[11px]">

                            <Handshake size={12} />

                            Партнер

                        </span>

                        <span className="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 sm:px-2.5 sm:py-1 sm:text-[11px]">

                            {listing.type || "Продаж"}

                        </span>

                        <div className="mt-1 flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 sm:mt-0 sm:contents">

                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 sm:text-xs">

                                <Clock3
                                    size={13}
                                    className="shrink-0"
                                />

                                {formatDate(listing.createdAt)}

                            </span>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 sm:text-xs">

                                <Eye size={14} />

                                {views}

                            </span>

                        </div>

                    </div>

                    {/* Інформація та фотографія */}

                    <div className="mt-2 flex min-w-0 flex-1 items-start gap-3">

                        {/* Інформація про товар */}

                        <div className="min-w-0 flex-1">

                            {/* Назва */}

                            <h3
                                title={listing.title}
                                className="line-clamp-2 break-words text-sm font-black leading-5 text-slate-950 transition group-hover:text-blue-700 sm:text-base"
                            >
                                {listing.title || "Товар без назви"}
                            </h3>

                            {/* Роздрібна та акційна ціна */}

                            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">

                                <span className={`min-w-0 break-words text-lg font-black leading-tight tracking-tight sm:text-xl ${hasDiscount
                                    ? "text-blue-600"
                                    : "text-blue-700"
                                    }`}>

                                    {formatPrice(finalPriceCents)}

                                </span>

                                {hasDiscount && (
                                    <>
                                        <span className="text-[11px] font-medium text-slate-400 line-through sm:text-xs">

                                            {formatPrice(
                                                retailPriceCents
                                            )}

                                        </span>

                                        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[10px] font-bold text-red-600">

                                            <Tag size={12} />

                                            Акція -{discountPercent}%

                                        </span>
                                    </>
                                )}

                            </div>

                            {/* Категорія та стан */}

                            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">

                                <span
                                    title={categoryName}
                                    className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700"
                                >

                                    <ShoppingBag
                                        size={17}
                                        className="shrink-0 text-blue-600"
                                    />

                                    <span className="truncate">
                                        {categoryName}
                                    </span>

                                </span>

                                {condition && (
                                    <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-600">

                                        <Package
                                            size={13}
                                            className="shrink-0 text-blue-600"
                                        />

                                        {condition}

                                    </span>
                                )}

                            </div>

                            {/* Оптова ціна */}

                            {wholesalePriceCents !== null && (
                                <div className="mt-2">

                                    <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700 sm:text-xs">

                                        <span className="shrink-0">
                                            Опт:
                                        </span>

                                        <span className="break-words font-bold">

                                            {formatPrice(
                                                wholesalePriceCents
                                            )}

                                        </span>

                                    </span>

                                </div>
                            )}

                        </div>

                        {/* Фотографія праворуч */}

                        <div className="relative shrink-0">

                            <div className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${compact
                                    ? "h-16 w-16"
                                    : isList
                                        ? "h-20 w-20"
                                        : "h-20 w-20 sm:h-24 sm:w-24"
                                }`}>

                                {firstImage ? (
                                    <img
                                        src={firstImage}
                                        alt={listing.title || "Товар"}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-slate-300">

                                        <ImageOff size={27} />

                                    </div>
                                )}

                                {images.length > 1 && (
                                    <span className="absolute bottom-1.5 right-1.5 rounded-md bg-slate-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">

                                        +{images.length - 1}

                                    </span>
                                )}

                            </div>

                        </div>

                    </div>

                    {/* Нижня частина картки */}

                    <div className="mt-auto pt-3">

                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-100 pt-3">

                            {/* Місцезнаходження */}

                            <div className="flex min-w-0 flex-1 items-center gap-1.5">

                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-blue-600">

                                    <MapPin size={14} />

                                </span>

                                <span
                                    className="min-w-0 truncate text-xs font-medium text-slate-600"
                                    title={city || "Місце не вказано"}
                                >

                                    {city || "Місце не вказано"}

                                </span>

                            </div>

                            {/* Детальніше */}

                            {isClickable && (
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-blue-600 transition group-hover:gap-2 group-hover:text-blue-700">

                                    Детальніше

                                    <ArrowRight size={14} />

                                </span>
                            )}

                        </div>

                    </div>

                </div>

            </Container>

            {/* Обране */}

            {canSeeFavorites && (
                <div className="absolute bottom-12 right-2 z-30">

                    <FavoriteButton listing={listing} />

                </div>
            )}

        </div>
    );
}