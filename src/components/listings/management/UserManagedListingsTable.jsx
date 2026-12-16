import {
    ImageOff,
    MapPin,
    Eye,
    Clock3,
    CheckCircle2,
    XCircle,
    Clock,
    AlertCircle,
    PauseCircle,
    Unlink,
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
// СТИЛІ ТАБЛИЦІ
// =====================================

const headerClass =
    "px-3 py-3 text-left text-xs font-medium whitespace-nowrap text-tertiary";

const cellClass =
    "px-3 py-3 align-middle text-sm text-secondary";


// =====================================
// РЯДОК ТАБЛИЦІ
// =====================================

const ListingTableRow = ({
    listing,

    deleting = false,

    onDelete,

    onOpenDetails,

}) => {

    const config =
        getUserManagedListingConfig(listing);

    const Summary = config.Summary;


    const statusData =
        getListingStatusData(listing);

    const isExpired =
        isListingExpired(listing);
    const StatusIcon =
        listing.status === "partner_paused"
            ? PauseCircle
            : listing.status === "partner_terminated"
                ? Unlink
                : isExpired
                    ? AlertCircle
                    : listing.status === "approved"
                        ? CheckCircle2
                        : listing.status === "cancelled"
                            ? XCircle
                            : Clock;
    const remainingTime =
        getListingRemainingTime(listing);


    const mainImage =
        getListingMainImage(listing);

    const location =
        getListingLocation(listing);


    return (

        <tr className="border-b border-border transition hover:bg-accent-soft/30 last:border-b-0">


            {/* ========================== */}
            {/* ОГОЛОШЕННЯ */}
            {/* ========================== */}

            <td className={cellClass}>

                <div className="flex min-w-0 items-center gap-3">


                    {/* Головна фотографія */}

                    <button
                        type="button"
                        disabled={deleting || !onOpenDetails}
                        onClick={() =>
                            onOpenDetails?.(listing.id)
                        }
                        title="Переглянути деталі"
                        aria-label="Переглянути деталі оголошення"
                        className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted transition hover:border-accent disabled:cursor-default"
                    >

                        <ImageOff
                            className="h-5 w-5 text-tertiary"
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

                    </button>


                    {/* Назва та місцезнаходження */}

                    <div className="min-w-0 flex-1">

                        <button
                            type="button"
                            disabled={deleting || !onOpenDetails}
                            onClick={() =>
                                onOpenDetails?.(listing.id)
                            }
                            title={listing.title || "Без назви"}
                            className="line-clamp-2 text-left text-sm font-medium leading-5 text-primary transition hover:text-accent disabled:cursor-default"
                        >

                            {listing.title || "Без назви"}

                        </button>


                        {location && (

                            <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-tertiary">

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


                        {/* Тип оголошення */}

                        <div className="mt-1.5 flex flex-wrap items-center gap-1">

                            <span className="inline-flex rounded-md border border-accent-border bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">

                                {listing.type || "Інше"}

                            </span>


                            {listing.listingKind === "partner" && (

                                <span className="inline-flex rounded-md border border-violet-100 bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300">

                                    {config.label}

                                </span>

                            )}

                        </div>

                    </div>

                </div>

            </td>

            {/* СТАТУС */}

            <td className={cellClass}>

                <div className="flex justify-center">

                    <span
                        title={statusData.label}
                        aria-label={statusData.label}
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${statusData.className}`}
                    >

                        <StatusIcon
                            className="h-4 w-4"
                            strokeWidth={1.8}
                        />

                    </span>

                </div>

            </td>


            {/* ========================== */}
            {/* ХАРАКТЕРИСТИКИ */}
            {/* ========================== */}

            <td className={cellClass}>

                {Summary ? (

                    <Summary
                        listing={listing}
                        variant="table"
                    />

                ) : (

                    <span className="text-xs text-tertiary">
                        —
                    </span>

                )}

            </td>


            {/* ========================== */}
            {/* ДАТА СТВОРЕННЯ */}
            {/* ========================== */}

            <td className={cellClass}>

                <span
                    title={formatListingDate(
                        listing.createdAt,
                        false
                    )}
                    className="whitespace-nowrap text-xs tabular-nums text-secondary"
                >

                    {formatListingDate(
                        listing.createdAt
                    )}

                </span>

            </td>


            {/* ========================== */}
            {/* ТЕРМІН ПУБЛІКАЦІЇ */}
            {/* ========================== */}

            <td className={cellClass}>

                {listing.status === "approved" ||
                    isExpired ? (

                    <div className="space-y-1">


                        <div className={`whitespace-nowrap text-xs font-medium tabular-nums ${isExpired
                            ? "text-tertiary"
                            : "text-success"
                            }`}>

                            {formatListingDate(
                                listing.expiresAt
                            )}

                        </div>


                        {remainingTime && (

                            <div className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-tertiary">

                                <Clock3
                                    className="h-3 w-3"
                                    strokeWidth={1.8}
                                />

                                {remainingTime}

                            </div>

                        )}


                        {isExpired && (

                            <div className="text-[11px] text-tertiary">

                                Термін закінчено

                            </div>

                        )}

                    </div>

                ) : (

                    <span className="text-xs text-tertiary">
                        —
                    </span>

                )}

            </td>


            {/* ========================== */}
            {/* ПЕРЕГЛЯДИ */}
            {/* ========================== */}

            <td className={cellClass}>

                <div className={`flex items-center gap-1.5 whitespace-nowrap text-xs ${Number(listing.views) > 0
                    ? "text-accent"
                    : "text-tertiary"
                    }`}>

                    <Eye
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.8}
                    />

                    <span className="font-medium tabular-nums">

                        {Number(listing.views) || 0}

                    </span>

                </div>

            </td>


            {/* ========================== */}
            {/* КНОПКИ КЕРУВАННЯ */}
            {/* ========================== */}

            <td className={cellClass}>

                <UserManagedListingActions
                    listing={listing}

                    deleting={deleting}

                    onDelete={onDelete}

                    onOpenDetails={onOpenDetails}

                    compact={true}

                    variant="table"
                />

            </td>


        </tr>
    );
};


// =====================================
// ОСНОВНИЙ КОМПОНЕНТ ТАБЛИЦІ
// =====================================

const UserManagedListingsTable = ({
    listings = [],

    deletingId = null,

    onDelete,

    onOpenDetails,

}) => {

    if (!listings.length) {
        return null;
    }


    return (

        <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">


            {/* Горизонтальна прокрутка */}

            <div
                className="overflow-x-auto overscroll-x-contain"
                tabIndex={0}
                role="region"
                aria-label="Таблиця моїх оголошень"
            >

                <table className="w-full min-w-[1100px] table-fixed border-collapse">


                    {/* Ширина колонок */}

                    <colgroup>

                        <col className="w-[25%]" />

                        <col className="w-[12%]" />

                        <col className="w-[18%]" />

                        <col className="w-[10%]" />

                        <col className="w-[12%]" />

                        <col className="w-[7%]" />

                        <col className="w-[16%]" />

                    </colgroup>


                    {/* Заголовок таблиці */}

                    <thead className="border-b border-border bg-muted">

                        <tr>

                            <th scope="col" className={headerClass}>
                                Оголошення
                            </th>

                            <th scope="col" className={`${headerClass} text-center`}>
                                Статус
                            </th>

                            <th scope="col" className={headerClass}>
                                Характеристики
                            </th>

                            <th scope="col" className={headerClass}>
                                Створено
                            </th>

                            <th scope="col" className={headerClass}>
                                Активне до
                            </th>

                            <th scope="col" className={headerClass}>
                                Перегляди
                            </th>

                            <th
                                scope="col"
                                className={`${headerClass} text-right`}
                            >
                                Дії
                            </th>

                        </tr>

                    </thead>


                    {/* Рядки таблиці */}

                    <tbody>

                        {listings.map((listing) => (

                            <ListingTableRow
                                key={listing.id}

                                listing={listing}

                                deleting={
                                    deletingId === listing.id
                                }

                                onDelete={onDelete}

                                onOpenDetails={onOpenDetails}
                            />

                        ))}

                    </tbody>


                </table>

            </div>

        </div>
    );
};

export default UserManagedListingsTable;