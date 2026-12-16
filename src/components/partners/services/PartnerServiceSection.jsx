import { useId, useState } from "react";

import {
    ChevronDown,
    LockKeyhole,
} from "lucide-react";

const SERVICE_STYLES = {
    blue: {
        icon: "bg-blue-50 text-[#2861ed] dark:bg-accent/15 dark:text-accent",
        hover: "hover:bg-blue-50/40 dark:hover:bg-accent/5",
        content: "border-blue-100 bg-blue-50/40 dark:border-accent/25 dark:bg-accent/5",
    },

    amber: {
        icon: "bg-amber-50 text-amber-600 dark:bg-warning/15 dark:text-warning",
        hover: "hover:bg-amber-50/40 dark:hover:bg-warning/5",
        content: "border-amber-100 bg-amber-50/40 dark:border-warning/25 dark:bg-warning/5",
    },

    emerald: {
        icon: "bg-emerald-50 text-emerald-600 dark:bg-success/15 dark:text-success",
        hover: "hover:bg-emerald-50/40 dark:hover:bg-success/5",
        content: "border-emerald-100 bg-emerald-50/40 dark:border-success/25 dark:bg-success/5",
    },
};

export default function PartnerServiceSection({
    title,
    description,
    icon: Icon,
    color = "blue",
    hasAccess = false,
    children,
}) {

    const [isOpen, setIsOpen] = useState(false);

    const contentId = useId();

    const styles =
        SERVICE_STYLES[color] || SERVICE_STYLES.blue;

    const expanded = hasAccess && isOpen;

    return (

        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">

            <button
                type="button"
                disabled={!hasAccess}
                aria-expanded={expanded}
                aria-controls={expanded ? contentId : undefined}
                onClick={() => setIsOpen((previous) => !previous)}
                className={`flex w-full items-center gap-3 p-4 text-left transition sm:gap-4 sm:p-5 ${
                    hasAccess
                        ? styles.hover
                        : "cursor-not-allowed"
                }`}
            >

                {/* Іконка */}

                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${styles.icon}`}>

                    <Icon
                        size={23}
                        strokeWidth={1.7}
                    />

                </div>


                {/* Назва та опис */}

                <div className="min-w-0 flex-1">

                    <h2 className="text-sm font-semibold text-primary sm:text-base">

                        {title}

                    </h2>

                    <p className="mt-1 text-xs leading-5 text-tertiary sm:text-sm">

                        {description}

                    </p>

                    {!hasAccess && (

                        <p className="mt-1.5 text-xs font-medium text-tertiary">

                            Послуга не підключена

                        </p>

                    )}

                </div>


                {/* Статус доступу */}

                {!hasAccess ? (

                    <LockKeyhole
                        size={18}
                        strokeWidth={1.8}
                        className="shrink-0 text-tertiary"
                    />

                ) : (

                    <ChevronDown
                        size={21}
                        strokeWidth={1.8}
                        className={`shrink-0 text-tertiary transition-transform duration-200 ${
                            expanded ? "rotate-180" : ""
                        }`}
                    />

                )}

            </button>


            {/* Вміст послуги */}

            {expanded && (

                <div
                    id={contentId}
                    className="border-t border-border p-4 sm:p-5"
                >

                    <div className={`rounded-xl border p-4 sm:p-5 ${styles.content}`}>

                        {children}

                    </div>

                </div>

            )}

        </section>

    );
}