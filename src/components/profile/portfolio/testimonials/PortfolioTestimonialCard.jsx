import {
    Quote,
    FolderCode,
    Pencil,
    Trash2,
    ExternalLink,
    ChevronRight,
} from "lucide-react";

import {
    normalizeProjectUrl,
    getProjectDomain,
} from "../../../../utils/portfolio/portfolioProjectsConfig";

export default function PortfolioTestimonialCard({
    testimonial,
    isEditing = false,
    onEdit,
    onRemove,
}) {

    const url = normalizeProjectUrl(
        testimonial.socialUrl
    );

    const domain = getProjectDomain(
        testimonial.socialUrl
    );

    const hasLink = Boolean(url) && !isEditing;

    const Content = hasLink ? "a" : "div";

    const linkProps = hasLink
        ? {
            href: url,
            target: "_blank",
            rel: "noopener noreferrer",
        }
        : {};

    return (

        <article className={`flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface shadow-card transition-all duration-300 ${hasLink
                ? "hover:border-accent-border hover:shadow-elevated"
                : ""
            }`}>

            {/* Кнопки керування */}

            {isEditing && (

                <div className="flex items-center justify-end gap-1 border-b border-border px-3 py-2">

                    <button
                        type="button"
                        onClick={() => onEdit(testimonial)}
                        aria-label="Редагувати відгук"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover hover:text-accent"
                    >
                        <Pencil size={16} />
                    </button>

                    <button
                        type="button"
                        onClick={() => onRemove(testimonial)}
                        aria-label="Видалити відгук"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-tertiary transition hover:bg-danger-soft hover:text-danger"
                    >
                        <Trash2 size={16} />
                    </button>

                </div>

            )}

            <Content
                {...linkProps}
                className="group flex min-w-0 flex-1 flex-col rounded-2xl p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-5"
            >

                {/* Інформація про клієнта */}

                <div className="flex items-start gap-3">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent-border bg-accent-soft text-lg font-bold text-accent">

                        {testimonial.imageUrl ? (

                            <img
                                src={testimonial.imageUrl}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                            />

                        ) : (

                            testimonial.name
                                ?.trim()
                                .charAt(0)
                                .toUpperCase()

                        )}

                    </div>

                    <div className="min-w-0 flex-1">

                        <h3 className="break-words text-sm font-bold text-primary sm:text-base">

                            {testimonial.name}

                        </h3>

                        <div className="mt-1 flex items-start gap-1.5 text-xs text-tertiary">

                            <FolderCode
                                size={14}
                                className="shrink-0"
                            />

                            <span className="break-words">

                                {testimonial.projectName}

                            </span>

                        </div>

                    </div>

                    <Quote
                        size={24}
                        strokeWidth={1.6}
                        className="shrink-0 text-accent/40"
                    />

                </div>


                {/* Текст відгуку */}

                <p className="mb-4 mt-4 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-secondary">

                    {testimonial.text}

                </p>


                {/* Перехід до профілю клієнта */}

                {hasLink && (

                    <div className="
                        mt-auto flex items-center gap-2
                        border-t border-border pt-3
                        text-xs font-medium text-accent
                        transition-opacity duration-200
                        [@media(hover:hover)_and_(pointer:fine)]:opacity-0
                        [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100
                        [@media(hover:hover)_and_(pointer:fine)]:group-focus-visible:opacity-100
                    ">

                        <ExternalLink
                            size={15}
                            className="shrink-0"
                        />

                        <div className="min-w-0 flex-1">

                            <span className="block">

                                Перейти до профілю

                            </span>

                            <span className="block truncate text-[10px] text-tertiary">

                                {domain}

                            </span>

                        </div>

                        <ChevronRight
                            size={15}
                            className="shrink-0"
                        />

                    </div>

                )}

            </Content>

        </article>

    );
}