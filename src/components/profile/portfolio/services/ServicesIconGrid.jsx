import {
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

export default function ServicesIconGrid({ items }) {

    return (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">

            {items.map((item) => {

                const Icon = getServiceIcon(item.icon);

                return (
                    <div
                        key={item.id}
                        className="group flex min-w-0 flex-col items-center rounded-2xl px-2 py-3 text-center sm:px-3"
                    >

                        {Icon && (

                            <div className="mb-3 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent transition-transform duration-200 group-hover:scale-110 sm:h-16 sm:w-16">

                                <Icon
                                    size={30}
                                    strokeWidth={1.6}
                                    aria-hidden="true"
                                />

                            </div>

                        )}

                        <h3 className="w-full break-words text-xs font-semibold text-primary sm:text-sm">

                            {item.name}

                        </h3>

                        {item.description && (

                            <p className="mt-1.5 w-full whitespace-pre-wrap break-words text-xs leading-5 text-secondary">

                                {item.description}

                            </p>

                        )}

                    </div>
                );
            })}

        </div>
    );
}