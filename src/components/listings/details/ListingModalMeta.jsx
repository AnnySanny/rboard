import { MapPin, Eye, Clock3 } from "lucide-react";

const ListingModalMeta = ({
    location,
    views = 0,
    remainingTime,
}) => {
    const itemClass =
        "inline-flex items-center gap-1.5";

    const iconClass =
        "h-[19px] w-[19px] shrink-0 text-accent sm:h-[17px] sm:w-[17px]";

    return (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-secondary sm:mt-5 sm:gap-x-6 sm:text-sm">

            {/* Місцезнаходження */}
            <span
                className={itemClass}
                title="Місцезнаходження"
            >
                {/* Світла тема */}
                <svg
                    className={`${iconClass} dark:hidden`}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path
                        fillRule="evenodd"
                        d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"
                    />
                </svg>

                {/* Темна тема */}
                <MapPin
                    className={`${iconClass} hidden dark:block`}
                />

                <span>
                    <span className="hidden sm:inline">
                        Місце:{" "}
                    </span>

                    {location || "Не вказано"}
                </span>
            </span>

            {/* Перегляди */}
            <span
                className={itemClass}
                title="Кількість переглядів"
            >
                <Eye className={iconClass} />

                <span>
                    <span className="hidden sm:inline">
                        Перегляди:{" "}
                    </span>

                    <span className="font-semibold text-accent">
                        {views}
                    </span>
                </span>
            </span>

            {/* Термін активності */}
            {remainingTime && (
                <span
                    className={`${itemClass} whitespace-nowrap`}
                    title="Оголошення активне ще"
                >
                    <Clock3 className={iconClass} />

                    <span>
                        <span className="hidden sm:inline">
                            Активне ще:{" "}
                        </span>

                        <span className="font-semibold text-accent">
                            {remainingTime.days}
                        </span> д,{" "}

                        <span className="font-semibold text-accent">
                            {remainingTime.hours}
                        </span> год,{" "}

                        <span className="font-semibold text-accent">
                            {remainingTime.minutes}
                        </span> хв
                    </span>
                </span>
            )}

        </div>
    );
};

export default ListingModalMeta;