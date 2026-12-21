import {
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

export default function ServicesList({ items }) {

    return (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">

            {items.map((item) => {

                const Icon = getServiceIcon(item.icon);

                return (
                    <li
                        key={item.id}
                        className="flex items-start gap-3 bg-surface p-3 transition hover:bg-muted sm:gap-4 sm:p-4"
                    >

                        {Icon && (

                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:h-12 sm:w-12">

                                <Icon
                                    size={22}
                                    strokeWidth={1.7}
                                    aria-hidden="true"
                                />

                            </span>

                        )}

                        <div className="min-w-0 flex-1 self-center">

                            <h3 className="break-words text-sm font-semibold text-primary sm:text-base">

                                {item.name}

                            </h3>

                            {item.description && (

                                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-secondary sm:text-sm sm:leading-6">

                                    {item.description}

                                </p>

                            )}

                        </div>

                    </li>
                );
            })}

        </ul>
    );
}