import {
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

export default function ServicesGrid({ items }) {

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {items.map((item) => {

                const Icon = getServiceIcon(item.icon);

                return (
                    <article
                        key={item.id}
                        className="group min-w-0 rounded-2xl border border-border bg-muted p-4 transition duration-200 hover:border-accent-border hover:shadow-card sm:p-5"
                    >

                        {Icon && (

                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition-transform duration-200 group-hover:scale-105">

                                <Icon
                                    size={25}
                                    strokeWidth={1.7}
                                    aria-hidden="true"
                                />

                            </div>

                        )}

                        <h3 className="break-words text-sm font-bold text-primary sm:text-base">

                            {item.name}

                        </h3>

                        {item.description && (

                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-secondary sm:text-sm sm:leading-6">

                                {item.description}

                            </p>

                        )}

                    </article>
                );
            })}

        </div>
    );
}