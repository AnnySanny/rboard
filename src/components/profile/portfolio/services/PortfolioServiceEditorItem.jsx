import {
    Pencil,
    Check,
    Trash2,
    Eye,
    EyeOff,
    ChevronUp,
    ChevronDown,
} from "lucide-react";

import ServiceIconPicker from "./ServiceIconPicker";
import {
    getServiceIconColorClasses,
} from "../../../../utils/portfolio/portfolioServiceColors";
import {
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

import {
    SERVICE_LIMITS,
} from "../../../../utils/portfolio/portfolioServicesConfig";

const ITEM_CLASSES = {
    list: "rounded-xl border border-border bg-muted/40 px-3 py-3 transition-colors sm:px-4 sm:py-3.5",
    cards: "group flex h-full flex-col rounded-xl border border-border bg-surface p-3.5 shadow-card transition-colors duration-200 motion-reduce:transition-none sm:p-4",
    icons: "group h-full rounded-xl px-2 py-3 transition-colors duration-200 sm:px-3 sm:py-4",
};


const ICON_CLASSES = {
    list: "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9",

    cards: "flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg",

    icons: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:h-11 sm:w-11",
};
const actionClass =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30 sm:h-8 sm:w-8";

export default function PortfolioServiceEditorItem({
    item,
    layout,
    index,
    total,
    controls = null,
}) {

    const isEditing = Boolean(controls);

    const isItemEditing =
        controls?.editingIds.includes(item.id) || false;

    const invalid =
        controls?.invalidIds.includes(item.id) || false;

    const Icon = getServiceIcon(item.icon);
    const colorClasses = getServiceIconColorClasses(item.iconColor);

    const iconClasses = `${ICON_CLASSES[layout]} ${colorClasses}`;

    const hoverColorClasses = colorClasses
        .split(/\s+/)
        .filter((className) => /^(dark:)?text-/.test(className))
        .join(" ");
    const isList = layout === "list";
    const isCard = layout === "cards";
    const isIconGrid = layout === "icons";
    const cardHoverClasses = Icon
        ? `
        ${hoverColorClasses}
        [border-color:color-mix(in_srgb,currentColor_8%,rgb(var(--color-border)))]
        [@media(hover:hover)_and_(pointer:fine)]:hover:[background-color:color-mix(in_srgb,currentColor_5%,rgb(var(--color-surface)))]
        [@media(hover:hover)_and_(pointer:fine)]:hover:[border-color:color-mix(in_srgb,currentColor_25%,rgb(var(--color-border)))]
        
        
    `
        : "[@media(hover:hover)_and_(pointer:fine)]:hover:shadow-elevated ";

    const iconHoverClasses = Icon
        ? `
        ${hoverColorClasses}
        [@media(hover:hover)_and_(pointer:fine)]:hover:[background-color:color-mix(in_srgb,currentColor_3%,rgb(var(--color-surface)))]
    `
        : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted";
    return (
        <article
            draggable={isEditing && !isItemEditing}
            onDragStart={(event) =>
                controls?.onDragStart(event, item.id)
            }
            onDragEnd={controls?.onDragEnd}
            onDragOver={controls?.onDragOver}
            onDrop={(event) =>
                controls?.onDrop(event, index)
            }
            className={`min-w-0 ${ITEM_CLASSES[layout]} ${isList
                ? Icon
                    ? `${hoverColorClasses} hover:[background-color:color-mix(in_srgb,currentColor_4%,rgb(var(--color-muted)))] hover:[border-color:color-mix(in_srgb,currentColor_25%,rgb(var(--color-border)))]`
                    : "hover:bg-muted"
                : isCard && !isEditing
                    ? cardHoverClasses
                    : isIconGrid && !isEditing
                        ? iconHoverClasses
                        : ""
                } ${isEditing && !isItemEditing
                    ? "cursor-grab active:cursor-grabbing"
                    : ""
                }`}
        >

            {/* Кнопки керування */}

            {isEditing && (

                <div className="mb-3 flex flex-wrap items-center justify-end gap-1">

                    {!item.visible && (

                        <span className="mr-auto text-xs text-warning">
                            Приховано
                        </span>

                    )}

                    <button
                        type="button"
                        onClick={() =>
                            controls.onToggleEdit(item.id)
                        }
                        aria-label={
                            isItemEditing
                                ? "Завершити редагування"
                                : "Редагувати послугу"
                        }
                        className={actionClass}
                    >

                        {isItemEditing ? (
                            <Check
                                size={17}
                                className="text-success"
                            />
                        ) : (
                            <Pencil size={15} />
                        )}

                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            controls.onRemove(item.id)
                        }
                        aria-label="Видалити послугу"
                        className={`${actionClass} hover:!bg-danger-soft hover:!text-danger`}
                    >

                        <Trash2 size={16} />

                    </button>

                </div>

            )}

            {/* Вміст послуги */}

            <div className={`flex ${isList
                ? "items-start gap-2.5 sm:gap-3"
                : isIconGrid
                    ? "flex-col items-center gap-2 text-center sm:gap-2.5"
                    : "flex-col items-start gap-1.5"
                }`}>

                {/* Іконка */}

                {isItemEditing ? (

                    <ServiceIconPicker
                        value={item.icon}
                        iconColor={item.iconColor}
                        className={iconClasses}

                        onChange={(icon) =>
                            controls.onChange(
                                item.id,
                                { icon }
                            )
                        }

                        onColorChange={(iconColor) =>
                            controls.onChange(
                                item.id,
                                { iconColor }
                            )
                        }
                    />

                ) : Icon ? (

                    <span className={`${iconClasses} ${isCard
                            ? "!bg-transparent !border-transparent !justify-start transition-colors duration-200 "
                            : isIconGrid && !isEditing
                                ? `
                transition-colors duration-200
                
                motion-safe:[@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-1
                [@media(hover:hover)_and_(pointer:fine)]:group-hover:[box-shadow:0_6px_20px_color-mix(in_srgb,currentColor_25%,transparent)]
            `
                                : ""
                        }`}>

                        <Icon
                            size={18}
                            strokeWidth={1.7}
                            aria-hidden="true"
                        />

                    </span>

                ) : null}

                {/* Назва та опис */}

                <div className="w-full min-w-0 flex-1 self-center">

                    {isItemEditing ? (

                        <div className="space-y-2.5">

                            <input
                                value={item.name}
                                maxLength={SERVICE_LIMITS.name}
                                placeholder="Назва послуги"
                                aria-label="Назва послуги"
                                aria-invalid={invalid}
                                onChange={(event) =>
                                    controls.onChange(
                                        item.id,
                                        {
                                            name: event.target.value,
                                        }
                                    )
                                }
                                className={`h-11 w-full rounded-xl border bg-input px-3 text-base text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-2 focus:ring-accent/15 sm:h-10 sm:text-sm ${invalid
                                    ? "border-danger"
                                    : "border-border"
                                    } ${isIconGrid
                                        ? "text-center"
                                        : ""
                                    }`}
                            />

                            <textarea
                                value={item.description}
                                rows={2}
                                maxLength={
                                    SERVICE_LIMITS.description
                                }
                                placeholder="Опис (необов'язково)"
                                aria-label="Опис послуги"
                                onChange={(event) =>
                                    controls.onChange(
                                        item.id,
                                        {
                                            description:
                                                event.target.value,
                                        }
                                    )
                                }
                                className={`w-full resize-y rounded-xl border border-border bg-input px-3 py-2.5 text-base leading-relaxed text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-2 focus:ring-accent/15 sm:text-sm ${isIconGrid
                                    ? "text-center"
                                    : ""
                                    }`}
                            />

                            {invalid && (

                                <p className="text-xs text-danger">
                                    Вкажіть назву.
                                </p>

                            )}

                        </div>

                    ) : (

                        <>

                            <h3 className={`break-words text-base leading-snug ${isCard
                                ? `font-semibold ${Icon ? hoverColorClasses || "text-primary" : "text-primary"}`
                                : "font-semibold text-primary"
                                }`}>

                                {item.name}

                            </h3>

                            {item.description && (

                                <p className={`mt-1.5 whitespace-pre-wrap break-words text-secondary ${isCard
                                    ? "text-sm leading-relaxed"
                                    : "text-sm leading-relaxed"
                                    }`}>

                                    {item.description}

                                </p>

                            )}

                        </>

                    )}

                </div>

            </div>

            {/* Додаткові налаштування під час редагування послуги */}

            {isItemEditing && (

                <div className="mt-3 flex flex-wrap items-center justify-end gap-1 border-t border-border pt-2">

                    <button
                        type="button"
                        onClick={() =>
                            controls.onChange(
                                item.id,
                                {
                                    visible: !item.visible,
                                }
                            )
                        }
                        title={
                            item.visible
                                ? "Приховати"
                                : "Показати"
                        }
                        aria-label={
                            item.visible
                                ? "Приховати послугу"
                                : "Показати послугу"
                        }
                        className={actionClass}
                    >

                        {item.visible ? (
                            <Eye size={16} />
                        ) : (
                            <EyeOff
                                size={16}
                                className="text-warning"
                            />
                        )}

                    </button>

                    <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                            controls.onMove(
                                item.id,
                                index - 1
                            )
                        }
                        aria-label="Перемістити вище"
                        className={actionClass}
                    >

                        <ChevronUp size={17} />

                    </button>

                    <button
                        type="button"
                        disabled={index === total - 1}
                        onClick={() =>
                            controls.onMove(
                                item.id,
                                index + 1
                            )
                        }
                        aria-label="Перемістити нижче"
                        className={actionClass}
                    >

                        <ChevronDown size={17} />

                    </button>

                </div>

            )}

        </article>
    );
}