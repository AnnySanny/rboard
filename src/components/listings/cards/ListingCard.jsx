
import FavoriteButton from "../actions//FavoriteButton";
import { Link } from "react-router-dom";
import useListingViewed from "../../../hooks/useListingViewed";
import useListingViewCount from "../../../hooks/useListingViewCount";
const formatDate = (date) => {
  if (!date) {
    return "Дата не вказана";
  }

  const normalizedDate =
    date?.toDate?.() ||
    (date instanceof Date ? date : new Date(date));

  if (Number.isNaN(normalizedDate.getTime())) {
    return "Дата не вказана";
  }

  return normalizedDate.toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const ListingCard = ({
  listing,
  viewMode = "grid",
  onClick,
  compact = false,
  canSeeFavorites = false,
  preview = false,
}) => {
  const isList = !compact && viewMode === "list";
  const isViewed = useListingViewed(
    preview ? null : listing.id
  );
const views = useListingViewCount(
    preview ? null : listing.id,
    listing.views
);

  return (
    <article
      className={`group relative h-full cursor-pointer overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition duration-300 hover:-translate-y-1 hover:border-accent-border hover:shadow-elevated ${compact
        ? "min-h-[185px] p-3 sm:min-h-[195px] sm:p-4"
        : isList
          ? "min-h-[180px] p-5 sm:flex sm:items-center sm:justify-between sm:p-6"
          : "min-h-[230px] p-5"
        }`}
    >
      {/* Декоративний фон */}
      <div
        className={`pointer-events-none absolute right-0 top-0 rounded-bl-full bg-accent-soft dark:bg-accent-soft/60 transition duration-300 group-hover:bg-blue-100 dark:group-hover:bg-accent-soft ${compact
          ? "h-16 w-16 sm:h-20 sm:w-20"
          : "h-24 w-24"
          }`}
      />
      {/* SEO-посилання на оголошення */}
      {!preview && (

        <Link
          to={`/listing/${listing.id}`}
          aria-label={`Відкрити оголошення: ${listing.title}`}
          className="absolute inset-0 z-10 rounded-2xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-accent"
          onClick={(event) => {

            if (!onClick) return;

            if (
              event.button !== 0 ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.altKey
            ) {
              return;
            }

            event.preventDefault();

            onClick();
          }}
        />

      )}
      <div className="relative flex h-full min-w-0 flex-1 flex-col">

        {/* Категорія, дата, перегляди */}

        {/* Категорія, дата та перегляди */}
        <div
          className={`flex ${compact
            ? "flex-col items-start gap-1.5"
            : "flex-col items-start gap-2 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center"
            }`}
        >
          {/* Категорія */}

          <span
            className={`inline-flex max-w-full items-center rounded-full border border-blue-100 dark:border-accent-border bg-accent-soft font-semibold text-blue-700 dark:text-accent ${compact
              ? "px-1.5 py-0.5 text-[9px] sm:text-[10px]"
              : "px-2.5 py-1 text-[11px]"
              }`}
          >

            <span className="truncate">
              {listing.category || "Інше"}
            </span>
          </span>

          {/* Дата та перегляди */}
          <div
            className={`flex items-center gap-x-3 gap-y-1 ${compact
              ? "flex-wrap"
              : "flex-nowrap min-[400px]:contents"
              }`}
          >
            {/* Дата */}
            <span
              className={`inline-flex items-center gap-1 font-medium text-tertiary ${compact
                ? "text-[10px] sm:text-xs"
                : "gap-1.5 text-xs"
                }`}
            >
              <svg
                className={
                  compact
                    ? "h-3 w-3 shrink-0"
                    : "h-3.5 w-3.5 shrink-0"
                }
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>

              <span>{formatDate(listing.createdAt)}</span>
            </span>

            {/* Перегляди */}
            <span
              className={`inline-flex items-center gap-1 font-semibold ${isViewed ? "text-accent" : "text-tertiary"} ${compact
                ? "text-[10px] sm:text-xs"
                : "gap-1.5 text-xs"
                }`}
            >
              <svg
                className={
                  compact
                    ? "h-3.5 w-3.5"
                    : "h-4 w-4"
                }
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>

              {views}
            </span>
          </div>
        </div>


        {/* Назва оголошення */}
        <h2
          className={`max-w-full truncate font-black leading-snug text-primary transition group-hover:text-blue-700 dark:group-hover:text-accent ${compact
            ? "mt-3 text-sm sm:text-base"
            : "mt-4 text-xl"
            }`}
          title={listing.title}
        >
          {listing.title}
        </h2>

        {/* Опис */}
        <p
          className={`max-w-2xl overflow-hidden text-secondary line-clamp-2 ${compact
            ? "mt-1 text-xs leading-5"
            : "mt-2 text-sm leading-6"
            }`}
        >
          {listing.description ||
            "Опис оголошення не вказано."}
        </p>

        {/* Нижня частина */}
        <div
          className={`mt-auto flex flex-col border-t border-border ${compact
            ? "gap-2 pt-3"
            : "gap-3 pt-5"
            } ${isList
              ? "sm:flex-row sm:items-center sm:justify-between"
              : ""
            }`}
        >
          {/* Місто */}
          <div
            className={`flex min-w-0 items-center font-medium text-secondary ${compact
              ? "gap-1.5 text-xs"
              : "gap-2 text-sm"
              }`}
          >
            <span
              className={`flex shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-hover ${compact
                ? "h-6 w-6"
                : "h-8 w-8"
                }`}
            >
              <svg
                className={`text-accent ${compact
                  ? "h-3.5 w-3.5"
                  : "h-4 w-4"
                  }`}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" />
              </svg>
            </span>

            <span className="truncate">
              {listing.location ||
                "Місце не вказано"}
            </span>
          </div>

          {/* Детальніше */}
          <span
            className={`inline-flex items-center self-start font-bold text-accent transition group-hover:text-blue-700 dark:group-hover:text-blue-300 ${compact
              ? "gap-1 text-xs group-hover:gap-2"
              : "gap-2 text-sm group-hover:gap-3"
              }`}
          >
            Детальніше

            <svg
              className={
                compact
                  ? "h-3.5 w-3.5"
                  : "h-4 w-4"
              }
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </span>
        </div>

        {/* Обране — тільки для звичайних користувачів */}
        {!preview && canSeeFavorites && (
          <div
            className={
              isList
                ? "absolute right-[-20px] top-[55px] z-20 origin-center scale-150"
                : "relative z-20"
            }
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <FavoriteButton listing={listing} />
          </div>
        )}

      </div>
    </article>
  );
};

export default ListingCard;
