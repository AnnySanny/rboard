import FavoriteButton from "../../../listings/actions/FavoriteButton";
import {
    House,
    MapPin,
    Ruler,
    Trees,
    PlayCircle,
    ArrowRight,
    Clock3,
    Eye,
    Handshake,
    Layers3,
    Building2,
} from "lucide-react";
import useListingViewed from "../../../../hooks/useListingViewed";
import useListingViewCount from "../../../../hooks/useListingViewCount";
const numberFormatter = new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: 2,
});

const formatNumber = (value) =>
    numberFormatter.format(Number(value));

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

const hasPositiveValue = (value) =>
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;

export default function RealEstateCard({
    listing,
    onClick,
    canSeeFavorites = false,
}) {
    const isViewed = useListingViewed(listing?.id);
    const views = useListingViewCount(
    listing?.id,
    listing?.views
);
    if (!listing) return null;

    const realEstate = listing.realEstate || {};
    const isLand = realEstate.propertyType === "land";
    const isCommercial = realEstate.propertyType === "commercial";
    const isClickable = typeof onClick === "function";

    const city =
        typeof listing.city === "string"
            ? listing.city
            : listing.city?.name || "";

    const currencySymbols = {
        USD: "$",
        EUR: "€",
        UAH: "₴",
    };

    const price =
        realEstate.price !== null &&
            realEstate.price !== undefined &&
            realEstate.price !== "" &&
            Number.isFinite(Number(realEstate.price))
            ? `${formatNumber(realEstate.price)} ${currencySymbols[realEstate.currency] ||
            realEstate.currency ||
            ""
            }`
            : "Ціна не вказана";

    const priceSuffix =
        isLand && realEstate.priceMode === "per_sotka"
            ? "/ сотку"
            : "";

    const hasVideo = Boolean(realEstate.video?.url);
   

    const Container = isClickable ? "button" : "article";

    return (
        <div className="relative h-full min-w-0">
            <Container
                {...(isClickable ? { type: "button" } : {})}
                onClick={
                    isClickable
                        ? () => onClick(listing)
                        : undefined
                }
                className={`group relative flex h-full min-h-[230px] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 text-left shadow-card transition duration-300 sm:p-5 ${isClickable
                    ? "cursor-pointer hover:-translate-y-1 hover:border-amber-200 dark:hover:border-warning-border hover:shadow-elevated focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warning/15"
                    : ""
                    }`}
            >

                {/* Декоративний фон */}
                <div className="pointer-events-none absolute right-0 top-0 h-20 w-20 rounded-bl-full bg-accent-soft dark:bg-accent-soft/60 transition-colors duration-300 group-hover:bg-amber-100 dark:group-hover:bg-warning-soft sm:h-24 sm:w-24" />

                <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">


                    {/* Категорія, партнер, дата, перегляди */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">

                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-warning/40 dark:bg-warning/10 dark:text-warning dark:shadow-[0_0_10px_rgba(251,191,36,0.15)] sm:px-2.5 sm:py-1 sm:text-[11px]">
                            <Handshake size={12} />
                            Партнер
                        </span>

                        <span className="inline-flex items-center rounded-full border border-blue-100 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:border-accent/40 dark:bg-accent/10 dark:text-blue-300 dark:shadow-[0_0_10px_rgba(114,154,255,0.18)] sm:px-2.5 sm:py-1 sm:text-[11px]">
                            {listing.type || "Продаж"}
                        </span>

                        {/* На мобільному окремий рядок */}
                        <div className="mt-1 flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 sm:mt-0 sm:contents">

                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-tertiary sm:text-xs">
                                <Clock3
                                    size={13}
                                    className="shrink-0"
                                />
                                {formatDate(listing.createdAt)}
                            </span>

                            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold sm:text-xs ${isViewed ? "text-accent" : "text-tertiary"}`}>
                                <Eye size={14} />
                                {views}
                            </span>

                        </div>
                    </div>


                    {/* Назва */}
                    <h3
                        title={listing.title}
                        className="mt-3 line-clamp-2 break-words text-sm font-black leading-5 text-primary transition group-hover:text-blue-700 dark:group-hover:text-accent sm:mt-4 sm:text-base"
                    >
                        {listing.title || "Об'єкт нерухомості"}
                    </h3>

                    {/* Ціна та додаткові позначки */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">

                        <span className="min-w-0 break-words text-lg font-black leading-tight tracking-tight text-blue-700 dark:text-accent sm:text-xl">
                            {price}
                            {priceSuffix && (
                                <span className="ml-1 text-[10px] font-semibold text-tertiary sm:text-xs">
                                    {priceSuffix}
                                </span>
                            )}
                        </span>

                        {realEstate.negotiable === true && (
                            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-success-soft dark:text-success">
                                <span className="sm:hidden">Торг</span>
                                <span className="hidden sm:inline">Можливий торг</span>
                            </span>
                        )}

                        {hasVideo && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-[10px] font-semibold text-blue-700 dark:text-accent">
                                <PlayCircle size={12} />
                                Відеоогляд
                            </span>
                        )}
                    </div>


                    {/* Характеристики нерухомості */}
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">

                        {/* Тип об'єкта */}
                        <span className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-muted px-3 py-2.5 text-xs font-semibold text-secondary sm:text-sm">
                            {isLand ? (
                                <Trees
                                    size={17}
                                    className="shrink-0 text-emerald-600 dark:text-success"
                                />
                            ) : isCommercial ? (
                                <Building2
                                    size={17}
                                    className="shrink-0 text-violet-600 dark:text-violet-400"
                                />
                            ) : (
                                <House
                                    size={17}
                                    className="shrink-0 text-accent"
                                />
                            )}

                            {isLand
                                ? "Ділянка"
                                : isCommercial
                                    ? "Комерція"
                                    : "Будинок"}
                        </span>

                        {/* Площа будинку */}
                        {!isLand &&
                            hasPositiveValue(realEstate.buildingArea) && (
                                <span className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted px-2.5 py-2.5 text-xs font-medium text-secondary sm:inline-flex sm:justify-start sm:gap-1 sm:px-2 sm:py-1 sm:text-[11px] sm:font-semibold">
                                    <Ruler
                                        className="h-4 w-4 shrink-0 text-accent sm:h-3 sm:w-3"
                                    />

                                    {formatNumber(realEstate.buildingArea)} м²
                                </span>
                            )}

                        {/* Площа ділянки */}
                        {hasPositiveValue(realEstate.landArea) && (
                            <span className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted px-2.5 py-2.5 text-xs font-medium text-secondary sm:inline-flex sm:justify-start sm:gap-1 sm:px-2 sm:py-1 sm:text-[11px] sm:font-semibold">
                                <Trees
                                    className="h-4 w-4 shrink-0 text-emerald-600 dark:text-success sm:h-3 sm:w-3"
                                />

                                {formatNumber(realEstate.landArea)} сот.
                            </span>
                        )}

                        {/* Поверховість */}
                        {!isLand &&
                            hasPositiveValue(realEstate.floors) && (
                                <span className="flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted px-2.5 py-2.5 text-xs font-medium text-secondary sm:inline-flex sm:justify-start sm:gap-1 sm:px-2 sm:py-1 sm:text-[11px] sm:font-semibold">
                                    <Layers3
                                        className="h-4 w-4 shrink-0 text-accent sm:h-3 sm:w-3"
                                    />

                                    {formatNumber(realEstate.floors)} пов.
                                </span>
                            )}
                    </div>


                    {/* Нижня частина */}
                    <div className="mt-auto pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">

                            {/* Місцезнаходження */}
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">

                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-hover text-accent">
                                    <MapPin size={14} />
                                </span>

                                <span
                                    className="min-w-0 truncate text-xs font-medium text-secondary"
                                    title={
                                        [city, listing.street]
                                            .filter(Boolean)
                                            .join(", ")
                                    }
                                >
                                    {[city, listing.street]
                                        .filter(Boolean)
                                        .join(", ") ||
                                        "Місце не вказано"}
                                </span>
                            </div>

                            {/* Детальніше */}
                            {isClickable && (
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-accent transition group-hover:gap-2 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                                    Детальніше
                                    <ArrowRight size={14} />
                                </span>
                            )}
                        </div>
                    </div>

                </div>
            </Container>

            {canSeeFavorites && (
                <div className="absolute bottom-12 right-2 z-30">
                    <FavoriteButton listing={listing} />
                </div>
            )}

        </div>
    );
}
