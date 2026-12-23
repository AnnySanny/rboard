import { useState } from "react";

import {
    Quote,
    FolderCode,
    Pencil,
    Trash2,
} from "lucide-react";

import {
    normalizeProjectUrl,
} from "../../../../utils/portfolio/portfolioProjectsConfig";

export default function PortfolioTestimonialCard({
    testimonial,
    isEditing = false,
    onEdit,
    onRemove,
}) {
    const [expanded, setExpanded] = useState(false);

    // Обмеження тексту відгуку
    const text = testimonial.text?.trim() || "";
    const limit = 150;

    const isLong = text.length > limit;
    const sliced = text.slice(0, limit);
    const lastSpace = sliced.lastIndexOf(" ");

    const shortText =
        lastSpace > limit * 0.7
            ? sliced.slice(0, lastSpace)
            : sliced;

    const url = normalizeProjectUrl(
        testimonial.socialUrl
    );

    const hasLink = Boolean(url) && !isEditing;

    return (
        <article className="group flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface shadow-card transition-all duration-300 hover:border-accent-border hover:shadow-elevated motion-safe:hover:-translate-y-0.5">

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

            <div className="flex min-w-0 flex-1 flex-col rounded-2xl p-4 sm:p-5">

                {/* Інформація про клієнта */}
                <div className="flex items-start gap-3">

                    {/* Аватарка */}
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

                    {/* Ім'я та проєкт */}
                    <div className="min-w-0 flex-1">

                        <h3 className="break-words text-sm font-bold text-primary sm:text-base">

                            {hasLink ? (
                                <a
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Перейти до профілю клієнта"
                                    className="text-accent transition hover:text-accent hover:underline focus-visible:underline sm:text-primary"
                                >
                                    {testimonial.name}
                                </a>
                            ) : (
                                testimonial.name
                            )}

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

                    {/* Іконка цитати */}
                    <Quote
                        size={24}
                        strokeWidth={1.6}
                        className="shrink-0 fill-transparent text-accent/40 transition-[fill,color] duration-300 group-hover:fill-accent group-hover:text-accent"
                    />

                </div>

                {/* Текст відгуку */}
                <p className="mt-4 flex-1 whitespace-pre-wrap break-words text-left text-sm leading-relaxed text-secondary">

                    {expanded || !isLong
                        ? text
                        : `${shortText.trimEnd()}…`}

                    {isLong && (
                        <>
                            {" "}
                            <button
                                type="button"
                                aria-expanded={expanded}
                                onClick={() =>
                                    setExpanded(previous => !previous)
                                }
                                className="inline whitespace-nowrap font-semibold text-accent transition hover:underline"
                            >
                                {expanded ? "Згорнути" : "Більше"}
                            </button>
                        </>
                    )}

                </p>

            </div>

        </article>
    );
}