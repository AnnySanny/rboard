import { Star, CalendarDays, MapPin } from "lucide-react";
import Skeleton from "../ui/Skeleton";

const ProfileHeaderMetrics = ({
    reviewStats,
    daysOnRBoard,
    cityName,
    showCity,
}) => {
    const itemClass =
        "flex min-w-0 flex-col items-center justify-center gap-1 px-2";

    const labelClass =
        "flex h-4 items-center justify-center gap-1.5 whitespace-nowrap text-[11px] font-medium leading-none text-tertiary sm:text-xs";

    const iconClass =
        "shrink-0 text-accent";

    return (
        <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-2xl bg-muted py-3 sm:py-4">

            {/* Рейтинг */}
            <div className={itemClass}>

                {reviewStats.loading ? (
                    <Skeleton className="h-5 w-12 rounded-md" />
                ) : (
                    <div className="flex items-baseline justify-center gap-1">

                        <span className="text-lg font-bold text-primary sm:text-xl">
                            {reviewStats.average
                                .toFixed(1)
                                .replace(".", ",")}
                        </span>

                        <span className="text-xs font-medium text-tertiary sm:text-sm">
                            / {reviewStats.count}
                        </span>

                    </div>
                )}

                <span className={labelClass}>
                    <Star
                        size={14}
                        className="shrink-0 fill-amber-400 text-amber-400"
                    />
                    Рейтинг
                </span>

            </div>

            {/* Дні на платформі */}
            <div className={itemClass}>

                <span className="text-lg font-bold text-primary sm:text-xl">
                    {daysOnRBoard != null
                        ? `${daysOnRBoard} дн.`
                        : "—"}
                </span>

                <span className={labelClass}>
                    <CalendarDays size={14} className={iconClass} />
                    На RBoard
                </span>

            </div>

            {/* Місто */}
            <div className={itemClass}>

                <span className="w-full break-words text-center text-base font-bold text-primary sm:text-xl">
                    {showCity && cityName
                        ? cityName
                        : "—"}
                </span>

                <span className={labelClass}>
                    <MapPin size={14} className={iconClass} />
                    Місто
                </span>

            </div>
        </div>
    );
};

export default ProfileHeaderMetrics;