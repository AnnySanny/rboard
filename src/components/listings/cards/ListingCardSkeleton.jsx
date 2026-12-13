import Skeleton from "../../ui/Skeleton";

const ListingCardSkeleton = ({
    viewMode = "grid",
    compact = false,
}) => {
    const isList =
        !compact && viewMode === "list";

    return (
        <article
            aria-hidden="true"
            className={`
                relative min-w-0 overflow-hidden
                rounded-2xl border border-border
                bg-surface shadow-card
                ${compact
                    ? "min-h-[185px] p-3 sm:min-h-[195px] sm:p-4"
                    : isList
                        ? "min-h-[180px] p-5 sm:p-6"
                        : "min-h-[230px] p-5"
                }
            `}
        >
            <div className="flex h-full flex-col">

                {/* Категорія, дата та перегляди */}
                <div className="flex flex-wrap items-center gap-2">

                    <Skeleton
                        className="h-6 w-20 rounded-full"
                    />

                    <Skeleton
                        className="h-3 w-28 rounded-md"
                    />

                    <Skeleton
                        className="h-3 w-10 rounded-md"
                    />

                </div>

                {/* Назва */}
                <Skeleton
                    className={`
                        mt-4 w-4/5 rounded-md
                        ${compact ? "h-4" : "h-5"}
                    `}
                />

                {/* Опис */}
                <div className="mt-3 space-y-2">

                    <Skeleton
                        className="h-3 w-full max-w-2xl rounded-md"
                    />

                    <Skeleton
                        className="h-3 w-2/3 max-w-lg rounded-md"
                    />

                </div>

                {/* Відступ */}
                <div className="min-h-5 flex-1" />

                {/* Нижня частина */}
                <div
                    className={`
                        flex flex-col gap-3
                        border-t border-border pt-4
                        ${isList
                            ? "sm:flex-row sm:items-center sm:justify-between"
                            : ""
                        }
                    `}
                >
                    {/* Місто */}
                    <div className="flex items-center gap-2">

                        <Skeleton
                            className="h-8 w-8 shrink-0 rounded-full"
                        />

                        <Skeleton
                            className="h-3 w-28 rounded-md"
                        />

                    </div>

                    {/* Детальніше */}
                    <Skeleton
                        className="h-3.5 w-24 rounded-md"
                    />

                </div>

            </div>
        </article>
    );
};

export default ListingCardSkeleton;