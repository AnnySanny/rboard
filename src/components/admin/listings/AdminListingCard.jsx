import {
    Maximize2,
    MapPin,
    UserRound,
    Phone,
    CalendarDays,
    Clock3,
    Eye,
    ImageOff,
    Images,
    ShieldCheck,
    ArrowUpRight,
} from "lucide-react";

const AdminListingCard = ({
    listing,
    statusData,
    isExpired,
    isAuthenticated,
    mainContact,
    remainingTime,
    formatDate,
    navigate,
    onOpenDetails,
    children,
}) => {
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

    return (
        <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-3.5 shadow-card transition-all duration-200 hover:border-accent-border hover:shadow-elevated sm:p-4">

            {/* Статус та розширення картки */}

            <div className="flex items-start justify-between gap-2">

                <div className="flex min-w-0 flex-wrap items-center gap-1.5">

                    <span
                        className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-medium ${statusData.className}`}
                    >
                        {statusData.label}
                    </span>

                    <span className="rounded-md bg-accent-soft px-2 py-1 text-[10px] font-medium text-accent">
                        {listing.type || "Не вказано"}
                    </span>

                    {listing.listingKind === "partner" && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 dark:bg-violet-500/15 px-2 py-1 text-[10px] font-medium text-violet-700 dark:text-violet-300">

                            <ShieldCheck className="h-3 w-3" />

                            {listing.partnerType === "real_estate"
                                ? "Нерухомість"
                                : listing.partnerType === "retail"
                                    ? "Товари"
                                    : "Партнерське"}

                        </span>
                    )}

                </div>

                <button
                    type="button"
                    onClick={() => onOpenDetails(listing.id)}
                    title="Переглянути всі деталі"
                    aria-label="Переглянути всі деталі"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-tertiary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent"
                >
                    <Maximize2
                        className="h-3.5 w-3.5"
                        strokeWidth={1.8}
                    />
                </button>

            </div>

            {/* Фотографія та основна інформація */}

            <div className="mt-3 flex items-start gap-3">

                <button
                    type="button"
                    onClick={() => onOpenDetails(listing.id)}
                    title="Переглянути фотографії"
                    aria-label="Переглянути фотографії"
                    className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted sm:h-28 sm:w-28"
                >
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={listing.title || "Оголошення"}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <ImageOff className="h-6 w-6 text-tertiary" />
                    )}

                    {images.length > 0 && (
                        <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-md bg-slate-950/65 px-1.5 py-1 text-[10px] text-white backdrop-blur-sm">

                            <Images className="h-3 w-3" />

                            {images.length}

                        </span>
                    )}
                </button>

                <div className="min-w-0 flex-1">

                    <button
                        type="button"
                        onClick={() => onOpenDetails(listing.id)}
                        className="block w-full text-left"
                        title={listing.title || "Без назви"}
                    >
                        <h2 className="line-clamp-2 break-words text-sm font-semibold leading-snug text-primary transition hover:text-accent sm:text-[15px]">
                            {listing.title || "Без назви"}
                        </h2>
                    </button>

                    <div className="mt-2 space-y-1.5">

                        {/* Автор */}

                        <div className="flex min-w-0 items-center gap-1.5 text-xs">

                            <UserRound className="h-3.5 w-3.5 shrink-0 text-tertiary" />

                            {isAuthenticated && listing.author?.uid ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/dashboard/users/${encodeURIComponent(
                                                listing.author.uid
                                            )}`
                                        )
                                    }
                                    className="flex min-w-0 items-center gap-1 text-left text-accent hover:underline"
                                >
                                    <span className="truncate">
                                        {listing.authorName || "Користувач"}
                                    </span>

                                    <ArrowUpRight className="h-3 w-3 shrink-0" />

                                </button>
                            ) : (
                                <span className="truncate text-secondary">
                                    {listing.authorName || "Не вказано"}
                                </span>
                            )}

                        </div>

                        {/* Населений пункт */}

                        <div className="flex items-center gap-1.5 text-xs text-tertiary">

                            <MapPin className="h-3.5 w-3.5 shrink-0 text-tertiary" />

                            <span className="truncate">
                                {listing.city?.name || "Місто не вказано"}
                            </span>

                        </div>

                        {/* Основний контакт */}

                        <div className="flex items-center gap-1.5 text-xs text-secondary">

                            <Phone className="h-3.5 w-3.5 shrink-0 text-tertiary" />

                            <span className="truncate">
                                {mainContact?.value || "Контакт не вказано"}
                            </span>

                        </div>

                    </div>

                </div>

            </div>

            {/* Перегляди та авторизація */}

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] sm:text-xs">

                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-tertiary">
                    <Eye className="h-3.5 w-3.5" />

                    {Number(listing.views ?? 0)} переглядів
                </span>

                <span
                    className={`rounded-md px-2 py-1 ${
                        isAuthenticated
                            ? "bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300"
                            : "bg-muted text-tertiary"
                    }`}
                >
                    {isAuthenticated
                        ? "Авторизований"
                        : "Гість"}
                </span>

            </div>

            {/* Дати */}

            <div className="mb-3 mt-3 space-y-2 rounded-xl bg-muted px-3 py-2.5">

                <div className="flex items-center justify-between gap-2 text-[11px]">

                    <span className="flex items-center gap-1.5 text-tertiary">

                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />

                        Створено

                    </span>

                    <span className="text-right font-medium tabular-nums text-secondary">
                        {formatDate(listing.createdAt)}
                    </span>

                </div>

                {listing.expiresAt &&
                    (
                        listing.status === "approved" ||
                        listing.status === "expired"
                    ) && (

                        <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px]">

                            <span className="flex items-center gap-1.5 text-tertiary">

                                <Clock3 className="h-3.5 w-3.5 shrink-0" />

                                {isExpired
                                    ? "Термін завершено"
                                    : "Залишилося"}

                            </span>

                            <span className="text-right font-medium tabular-nums text-accent">

                                {!isExpired && remainingTime
                                    ? `${remainingTime.days}д ${remainingTime.hours}г ${remainingTime.minutes}хв`
                                    : formatDate(listing.expiresAt)}

                            </span>

                        </div>
                    )}

            </div>

            {/* Компонент адміністративних дій */}

            <div className="mt-auto">
                {children}
            </div>

        </article>
    );
};

export default AdminListingCard;