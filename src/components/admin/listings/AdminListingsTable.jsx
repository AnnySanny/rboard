import {
    ImageOff,
    ArrowUpRight,
    Eye,
    ShieldCheck,
    CheckCircle2,
    Clock3,
    XCircle,
    AlertCircle,
    Unlink,
    PauseCircle,
} from "lucide-react";

const TableHeader = ({ children, className = "" }) => (
    <th
        scope="col"
        className={`whitespace-nowrap px-3 py-3 text-left text-xs font-medium text-tertiary ${className}`}
    >
        {children}
    </th>
);

const TableCell = ({ children, className = "" }) => (
    <td
        className={`px-3 py-3 align-middle text-xs text-secondary ${className}`}
    >
        {children}
    </td>
);
const getStatusIcon = (status, isExpired) => {

    if (status === "partner_terminated") {
        return {
            Icon: Unlink,
            className: "text-danger",
            label: "Партнерство розірвано",
        };
    }

    if (status === "partner_paused") {
        return {
            Icon: PauseCircle,
            className: "text-warning",
            label: "Партнерство призупинено",
        };
    }
    if (isExpired || status === "expired") {
        return {
            Icon: AlertCircle,
            className: "text-tertiary",
            label: "Термін завершено",
        };
    }

    if (status === "approved") {
        return {
            Icon: CheckCircle2,
            className: "text-success",
            label: "Опубліковано",
        };
    }

   if (status === "cancelled" || status === "rejected") {
        return {
            Icon: XCircle,
            className: "text-danger",
            label: "Відхилено",
        };
    }

    return {
        Icon: Clock3,
        className: "text-warning",
        label: "На перевірці",
    };
};
const AdminListingsTable = ({
    listings,
    getStatusData,
    isListingExpired,
    getListingContacts,
    getRemainingTime,
    formatDate,
    navigate,
    onOpenDetails,
    renderActions,
}) => {
    return (
        <div className="mt-4 min-w-0 max-w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-card">

            <div className="w-full overflow-x-auto managed-listing-scroll">

                <table className="w-full min-w-[1120px] border-collapse text-left">

                    <caption className="sr-only">
                        Таблиця оголошень
                    </caption>

                    {/* ЗАГОЛОВКИ */}

                    <thead className="border-b border-border bg-muted">

                        <tr>
                            <TableHeader className="min-w-[220px]">
                                Оголошення
                            </TableHeader>

                            <TableHeader className="min-w-[140px]">
                                Автор та контакт
                            </TableHeader>

                            <TableHeader>
                                Місто
                            </TableHeader>

                            <TableHeader className="text-center">
                                Статус
                            </TableHeader>

                            <TableHeader className="min-w-[150px]">
                                Дати
                            </TableHeader>

                            <TableHeader className="text-center">
                                Перегляди
                            </TableHeader>

                            <TableHeader className="w-px border-l border-border text-center">
                                Керування
                            </TableHeader>

                            <TableHeader className="border-l border-border text-center">
                                Дії
                            </TableHeader>
                        </tr>

                    </thead>


                    {/* ОГОЛОШЕННЯ */}

                    <tbody className="divide-y divide-border">

                        {listings.map((listing) => {

                            const isExpired =
                                isListingExpired(listing);

                            const statusIconData = getStatusIcon(
                                listing.status,
                                isExpired
                            );
                            const isAuthenticated =
                                Boolean(
                                    listing.author?.isAuthenticated
                                );

                            const mainContact =
                                getListingContacts(listing)[0];

                            const images = Array.isArray(listing.images)
                                ? listing.images
                                : [];

                            const firstImage = images[0];

                            const imageUrl =
                                typeof firstImage === "string"
                                    ? firstImage
                                    : firstImage?.url ||
                                    firstImage?.secure_url ||
                                    firstImage?.secureUrl ||
                                    firstImage?.imageUrl ||
                                    firstImage?.src ||
                                    "";

                            const city =
                                typeof listing.city === "string"
                                    ? listing.city
                                    : listing.city?.name;

                            const isPartner =
                                listing.listingKind === "partner";

                            const partnerLabel =
                                listing.partnerType === "real_estate"
                                    ? "Нерухомість"
                                    : listing.partnerType === "retail"
                                        ? "Товари"
                                        : "Партнерське";

                            const hasExpiration =
                                listing.expiresAt &&
                                (
                                    listing.status === "approved" ||
                                    listing.status === "expired"
                                );

                            return (
                                <tr
                                    key={listing.id}
                                    className="transition-colors hover:bg-accent-soft/30"
                                >

                                    {/* ОГОЛОШЕННЯ */}

                                    <TableCell>
                                        <div className="flex min-w-0 items-center gap-3">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onOpenDetails(listing.id)
                                                }
                                                aria-label="Переглянути фотографії оголошення"
                                                className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted"
                                            >
                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt=""
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageOff className="h-4 w-4 text-tertiary" />
                                                )}

                                                {images.length > 1 && (
                                                    <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-950/65 px-1 text-[9px] text-white">
                                                        {images.length}
                                                    </span>
                                                )}
                                            </button>

                                            <div className="min-w-0 max-w-[220px]">

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onOpenDetails(listing.id)
                                                    }
                                                    title={
                                                        listing.title ||
                                                        "Без назви"
                                                    }
                                                    className="block w-full text-left text-[13px] font-medium leading-snug text-primary transition hover:text-accent"
                                                >
                                                    <span className="line-clamp-2 break-words">
                                                        {listing.title ||
                                                            "Без назви"}
                                                    </span>
                                                </button>

                                                <div className="mt-1.5 flex flex-wrap items-center gap-1">

                                                    <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">
                                                        {listing.type ||
                                                            "Не вказано"}
                                                    </span>

                                                    {isPartner && (
                                                        <span className="inline-flex items-center gap-1 rounded bg-violet-50 dark:bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-600 dark:text-violet-300">

                                                            <ShieldCheck className="h-3 w-3" />

                                                            {partnerLabel}

                                                        </span>
                                                    )}

                                                </div>

                                            </div>
                                        </div>
                                    </TableCell>


                                    {/* АВТОР */}

                                    <TableCell>
                                        <div className="max-w-[160px]">

                                            {isAuthenticated &&
                                                listing.author?.uid ? (

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(
                                                            `/dashboard/users/${encodeURIComponent(
                                                                listing.author.uid
                                                            )}`
                                                        )
                                                    }
                                                    title={listing.authorName}
                                                    className="flex max-w-full items-center gap-1 text-left font-medium text-accent hover:underline"
                                                >
                                                    <span className="line-clamp-2 break-words">
                                                        {listing.authorName ||
                                                            "Користувач"}
                                                    </span>

                                                    <ArrowUpRight className="h-3 w-3 shrink-0" />

                                                </button>

                                            ) : (

                                                <span className="line-clamp-2 break-words text-secondary">
                                                    {listing.authorName ||
                                                        "Не вказано"}
                                                </span>

                                            )}

                                            <p className={`mt-1 text-[10px] ${isAuthenticated
                                                ? "text-violet-500 dark:text-violet-300"
                                                : "text-tertiary"
                                                }`}>
                                                {isAuthenticated
                                                    ? "Авторизований"
                                                    : "Гість"}
                                            </p>
                                            {mainContact && (
                                                <div className="mt-1.5">
                                                    <p
                                                        title={mainContact.value}
                                                        className="max-w-[145px] truncate text-secondary"
                                                    >
                                                        {mainContact.value}
                                                    </p>

                                                    {listing.hidePhone === true &&
                                                        mainContact.type !== "link" && (
                                                            <p className="mt-1 text-[10px] text-accent">
                                                                Приховано
                                                            </p>
                                                        )}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>

                                    {/* МІСТО */}

                                    <TableCell>
                                        <p className="max-w-[110px] break-words">
                                            {city || "—"}
                                        </p>
                                    </TableCell>


                                    {/* СТАТУС */}

                                    <TableCell className="text-center">
                                        <span
                                            title={statusIconData.label}
                                            aria-label={statusIconData.label}
                                            className="inline-flex items-center justify-center"
                                        >
                                            <statusIconData.Icon
                                                className={`h-5 w-5 ${statusIconData.className}`}
                                                strokeWidth={1.9}
                                            />
                                        </span>
                                    </TableCell>


                                    {/* ДАТИ */}

                                    <TableCell>
                                        <div className="space-y-1 tabular-nums">
                                            <div>
                                                <p className="text-[10px] text-tertiary">
                                                    Створено
                                                </p>

                                                <p className="text-[11px] text-secondary">
                                                    {formatDate(listing.createdAt)}
                                                </p>
                                            </div>

                                            {hasExpiration && (
                                                <div>
                                                    <p className="text-[10px] text-tertiary">
                                                        Активне до
                                                    </p>

                                                    <p className="text-[11px] text-secondary">
                                                        {formatDate(listing.expiresAt)}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>


                                    {/* ПЕРЕГЛЯДИ */}

                                    <TableCell className="text-center">
                                        <span
                                            className={`inline-flex items-center justify-center gap-1.5 tabular-nums ${Number(listing.views ?? 0) > 0
                                                ? "text-accent"
                                                : "text-tertiary"
                                                }`}
                                        >
                                            <Eye
                                                className={`h-3.5 w-3.5 ${Number(listing.views ?? 0) > 0
                                                    ? "text-accent"
                                                    : "text-tertiary"
                                                    }`}
                                            />

                                            {Number(listing.views ?? 0)}
                                        </span>
                                    </TableCell>


                                    {/* КЕРУВАННЯ */}

                                    <TableCell className="border-l border-border">

                                        {renderActions(
                                            listing,
                                            isExpired,
                                            "management"
                                        )}

                                    </TableCell>


                                    {/* ДІЇ */}

                                    <TableCell className="border-l border-border">
                                        {renderActions(
                                            listing,
                                            isExpired,
                                            "buttons"
                                        )}
                                    </TableCell>

                                </tr>
                            );
                        })}

                    </tbody>

                </table>

            </div>

        </div>
    );
};

export default AdminListingsTable;