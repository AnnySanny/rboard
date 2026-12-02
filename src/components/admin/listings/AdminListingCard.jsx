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
        <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition-all duration-200 hover:border-blue-200 hover:shadow-md sm:p-4">

            {/* Статус та розширення картки */}

            <div className="flex items-start justify-between gap-2">

                <div className="flex min-w-0 flex-wrap items-center gap-1.5">

                    <span
                        className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-medium ${statusData.className}`}
                    >
                        {statusData.label}
                    </span>

                    <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-medium text-blue-700">
                        {listing.type || "Не вказано"}
                    </span>

                    {listing.listingKind === "partner" && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-1 text-[10px] font-medium text-violet-700">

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
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#2861ed]"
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
                    className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 sm:h-28 sm:w-28"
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
                        <ImageOff className="h-6 w-6 text-slate-300" />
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
                        <h2 className="line-clamp-2 break-words text-sm font-semibold leading-snug text-slate-900 transition hover:text-blue-600 sm:text-[15px]">
                            {listing.title || "Без назви"}
                        </h2>
                    </button>

                    <div className="mt-2 space-y-1.5">

                        {/* Автор */}

                        <div className="flex min-w-0 items-center gap-1.5 text-xs">

                            <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />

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
                                    className="flex min-w-0 items-center gap-1 text-left text-blue-600 hover:underline"
                                >
                                    <span className="truncate">
                                        {listing.authorName || "Користувач"}
                                    </span>

                                    <ArrowUpRight className="h-3 w-3 shrink-0" />

                                </button>
                            ) : (
                                <span className="truncate text-slate-600">
                                    {listing.authorName || "Не вказано"}
                                </span>
                            )}

                        </div>

                        {/* Населений пункт */}

                        <div className="flex items-center gap-1.5 text-xs text-slate-500">

                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                            <span className="truncate">
                                {listing.city?.name || "Місто не вказано"}
                            </span>

                        </div>

                        {/* Основний контакт */}

                        <div className="flex items-center gap-1.5 text-xs text-slate-600">

                            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                            <span className="truncate">
                                {mainContact?.value || "Контакт не вказано"}
                            </span>

                        </div>

                    </div>

                </div>

            </div>

            {/* Перегляди та авторизація */}

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] sm:text-xs">

                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-slate-500">
                    <Eye className="h-3.5 w-3.5" />

                    {Number(listing.views ?? 0)} переглядів
                </span>

                <span
                    className={`rounded-md px-2 py-1 ${
                        isAuthenticated
                            ? "bg-violet-50 text-violet-600"
                            : "bg-slate-100 text-slate-500"
                    }`}
                >
                    {isAuthenticated
                        ? "Авторизований"
                        : "Гість"}
                </span>

            </div>

            {/* Дати */}

            <div className="mb-3 mt-3 space-y-2 rounded-xl bg-slate-50 px-3 py-2.5">

                <div className="flex items-center justify-between gap-2 text-[11px]">

                    <span className="flex items-center gap-1.5 text-slate-500">

                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />

                        Створено

                    </span>

                    <span className="text-right font-medium tabular-nums text-slate-700">
                        {formatDate(listing.createdAt)}
                    </span>

                </div>

                {listing.expiresAt &&
                    (
                        listing.status === "approved" ||
                        listing.status === "expired"
                    ) && (

                        <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px]">

                            <span className="flex items-center gap-1.5 text-slate-500">

                                <Clock3 className="h-3.5 w-3.5 shrink-0" />

                                {isExpired
                                    ? "Термін завершено"
                                    : "Залишилося"}

                            </span>

                            <span className="text-right font-medium tabular-nums text-[#2861ed]">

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