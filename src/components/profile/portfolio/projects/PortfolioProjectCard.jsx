import {
    Globe,
    ExternalLink,
    Pencil,
    Trash2,
    LayoutTemplate,
} from "lucide-react";

import {
    normalizeProjectUrl,
    getProjectDomain,
} from "../../../../utils/portfolio/portfolioProjectsConfig";

export default function PortfolioProjectCard({
    project,
    isEditing = false,
    onEdit,
    onRemove,
    onDiscuss,
}) {

    const url = normalizeProjectUrl(project.url);

    const domain = getProjectDomain(project.url);

    const Content = url && !isEditing ? "a" : "div";

    const linkProps =
        url && !isEditing
            ? {
                href: url,
                target: "_blank",
                rel: "noopener noreferrer",
            }
            : {};

    return (
        <article className="group relative flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface shadow-card transition-all duration-300 hover:border-accent-border hover:shadow-elevated">

            {isEditing && (

                <div className="flex items-center justify-end gap-1 border-b border-border p-2">

                    <button
                        type="button"
                        onClick={() => onEdit(project)}
                        aria-label="Редагувати проєкт"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover hover:text-accent"
                    >
                        <Pencil size={16} />
                    </button>

                    <button
                        type="button"
                        onClick={() => onRemove(project)}
                        aria-label="Видалити проєкт"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-tertiary transition hover:bg-danger-soft hover:text-danger"
                    >
                        <Trash2 size={16} />
                    </button>

                </div>

            )}

            <Content
                {...linkProps}
                className="flex min-w-0 flex-1 flex-col"
            >

                {/* Майбутнє прев'ю проєкту */}

                <div className={`flex aspect-video items-center justify-center overflow-hidden border-b border-border bg-accent-soft text-accent ${isEditing ? "" : "rounded-t-2xl"
                    }`}>

                    {project.imageUrl ? (

                        <img
                            src={project.imageUrl}
                            alt={project.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                    ) : (

                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-accent-border bg-surface transition-transform duration-300 group-hover:scale-105">

                            <Globe
                                size={28}
                                strokeWidth={1.6}
                            />

                        </div>

                    )}

                </div>

                <div className="flex flex-1 flex-col p-4">

                    <h3 className="break-words text-sm font-bold text-primary transition group-hover:text-accent sm:text-base">

                        {project.name}

                    </h3>

                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-accent">

                        <span className="min-w-0 flex-1 truncate">

                            {domain}

                        </span>

                        <ExternalLink
                            size={13}
                            className="shrink-0"
                        />

                    </div>

                    {project.description && (

                        <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-secondary sm:text-sm">

                            {project.description}

                        </p>

                    )}

                </div>

            </Content>
            {!isEditing && onDiscuss && (

                <div className="group/inquiry absolute right-2.5 top-2.5 z-10">

                    <button
                        type="button"
                        onClick={onDiscuss}
                        aria-label="Взяти цей сайт за основу"
                        className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-accent-border bg-surface px-2.5 text-accent shadow-sm transition hover:bg-accent-soft active:scale-95 sm:w-9 sm:px-0"
                    >
                        <LayoutTemplate
                            size={18}
                            strokeWidth={1.8}
                        />

                        <span className="text-xs font-medium sm:hidden">
                            За основу
                        </span>

                    </button>

                    <span className="pointer-events-none absolute right-0 top-full mt-2 hidden w-max rounded-lg border border-border bg-elevated px-3 py-2 text-xs font-medium text-primary opacity-0 shadow-elevated transition group-hover/inquiry:opacity-100 group-focus-within/inquiry:opacity-100 sm:block">

                        Взяти цей сайт за основу

                    </span>

                </div>

            )}
        </article>
    );
}