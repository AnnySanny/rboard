import {
    CalendarDays,
    Clock3,
    Eye,
    MapPin,
    ImageOff,
    Images,
} from "lucide-react";

import UserManagedListingActions from "./UserManagedListingActions";

import {
    getUserManagedListingConfig,
} from "../../../utils/listings/userManagedListingConfig";

import {
    formatListingDate,
    getListingStatusData,
    isListingExpired,
    getListingRemainingTime,
    getListingMainImage,
    getListingLocation,
} from "../../../utils/listings/userManagedListingUtils";


// =====================================
// КОМПАКТНИЙ РЯДОК ІНФОРМАЦІЇ
// =====================================

const InfoRow = ({
    Icon,
    label,
    value,
    valueClassName = "text-secondary",
}) => (

    <div className="flex min-w-0 items-center justify-between gap-2 text-xs">

        <span className="inline-flex shrink-0 items-center gap-1.5 text-tertiary">

            <Icon
                className="h-3.5 w-3.5"
                strokeWidth={1.8}
            />

            {label}

        </span>

        <span className={`min-w-0 truncate text-right font-medium ${valueClassName}`}>

            {value}

        </span>

    </div>
);


// =====================================
// КАРТКА ОГОЛОШЕННЯ
// =====================================

const UserManagedListingCard = ({
    listing,

    deleting = false,

    onDelete,

    onOpenDetails,

}) => {

    if (!listing) {
        return null;
    }


    const config =
        getUserManagedListingConfig(listing);

    const Summary = config.Summary;


    const statusData =
        getListingStatusData(listing);

    const isExpired =
        isListingExpired(listing);

    const remainingTime =
        getListingRemainingTime(listing);


    const mainImage =
        getListingMainImage(listing);

    const imagesCount =
        Array.isArray(listing.images)
            ? listing.images.length
            : 0;


    const location =
        getListingLocation(listing);


    const description =
        listing.comment ||
        listing.description ||
        "";


    const isPartner =
        listing.listingKind === "partner";


    return (

        <article className="flex h-full min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-card transition hover:border-accent-border hover:shadow-elevated">


            {/* ========================== */}
            {/* ТИП ТА СТАТУС */}
            {/* ========================== */}

            <div className="flex flex-wrap items-center gap-1.5">

                <span className="inline-flex max-w-full items-center rounded-md border border-accent-border bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent">

                    {listing.type || "Інше"}

                </span>


                <span className={`inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-medium ${statusData.className}`}>

                    {statusData.label}

                </span>


                {isPartner && (

                    <span className="inline-flex items-center rounded-md border border-violet-100 bg-violet-50 px-2 py-1 text-[11px] font-medium text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300">

                        Партнер

                    </span>

                )}

            </div>


            {/* ========================== */}
            {/* ФОТО ТА ОСНОВНА ІНФОРМАЦІЯ */}
            {/* ========================== */}

            <div className="flex min-w-0 items-start gap-3">


                {/* Головна фотографія */}

                <button
                    type="button"
                    disabled={!onOpenDetails || deleting}
                    onClick={() =>
                        onOpenDetails?.(listing.id)
                    }
                    title="Переглянути деталі оголошення"
                    aria-label="Переглянути деталі оголошення"
                    className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted transition hover:border-accent disabled:cursor-default"
                >

                    <ImageOff
                        className="h-7 w-7 text-tertiary"
                        strokeWidth={1.5}
                    />


                    {mainImage && (

                        <img
                            key={mainImage}
                            src={mainImage}
                            alt={listing.title || "Оголошення"}
                            loading="lazy"
                            decoding="async"
                            onError={(event) => {
                                event.currentTarget.style.display =
                                    "none";
                            }}
                            className="absolute inset-0 h-full w-full object-cover"
                        />

                    )}


                    {imagesCount > 1 && (

                        <span className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded-md bg-slate-950/65 px-1.5 py-0.5 text-[10px] text-white">

                            <Images
                                className="h-3 w-3"
                                strokeWidth={1.8}
                            />

                            {imagesCount}

                        </span>

                    )}

                </button>


                {/* Назва та місцезнаходження */}

                <div className="min-w-0 flex-1 space-y-2">

                    <button
                        type="button"
                        disabled={!onOpenDetails || deleting}
                        onClick={() =>
                            onOpenDetails?.(listing.id)
                        }
                        title={listing.title || "Без назви"}
                        className="line-clamp-2 w-full text-left text-sm font-semibold leading-5 text-primary transition hover:text-accent disabled:cursor-default"
                    >

                        {listing.title || "Без назви"}

                    </button>


                    {location && (

                        <div className="flex min-w-0 items-center gap-1.5 text-xs text-tertiary">

                            <MapPin
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={1.8}
                            />

                            <span
                                className="truncate"
                                title={location}
                            >

                                {location}

                            </span>

                        </div>

                    )}


                    <div className="flex items-center gap-1.5 text-xs text-tertiary">

                        <Eye
                            className="h-3.5 w-3.5"
                            strokeWidth={1.8}
                        />

                        <span className="font-medium text-secondary tabular-nums">

                            {Number(listing.views) || 0}

                        </span>

                        переглядів

                    </div>

                </div>

            </div>


            {/* ========================== */}
            {/* ХАРАКТЕРИСТИКИ ПАРТНЕРА */}
            {/* ========================== */}

            {Summary && (

                <div className="rounded-xl border border-border bg-muted/80 p-2.5">

                    <Summary
                        listing={listing}
                        variant="card"
                    />

                </div>

            )}


            {/* ========================== */}
            {/* КОРОТКИЙ ОПИС */}
            {/* ========================== */}

            {!Summary && description && (

                <p className="line-clamp-2 break-words text-xs leading-5 text-tertiary">

                    {description}

                </p>

            )}


            {/* ========================== */}
            {/* ДАТИ ТА ТЕРМІН ДІЇ */}
            {/* ========================== */}

            <div className="mt-auto space-y-2 border-t border-border pt-2.5">


                <InfoRow
                    Icon={CalendarDays}
                    label="Створено"
                    value={
                        formatListingDate(
                            listing.createdAt
                        )
                    }
                />


                {(listing.status === "approved" ||
                    isExpired) && (

                    <InfoRow
                        Icon={Clock3}
                        label={
                            isExpired
                                ? "Завершено"
                                : "Активне до"
                        }
                        value={
                            formatListingDate(
                                listing.expiresAt
                            )
                        }
                        valueClassName={
                            isExpired
                                ? "text-tertiary"
                                : "text-success"
                        }
                    />

                )}


                {remainingTime && (

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-success-soft px-2 py-1.5 text-[11px]">

                        <span className="text-success">

                            Залишилося

                        </span>

                        <span className="font-medium text-success tabular-nums">

                            {remainingTime}

                        </span>

                    </div>

                )}

            </div>


            {/* ========================== */}
            {/* КНОПКИ КЕРУВАННЯ */}
            {/* ========================== */}

            <UserManagedListingActions
                listing={listing}

                deleting={deleting}

                onDelete={onDelete}

                onOpenDetails={onOpenDetails}

                compact={true}

                variant="card"
            />


        </article>
    );
};

export default UserManagedListingCard;