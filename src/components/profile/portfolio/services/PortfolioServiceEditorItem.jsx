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
    getServiceIcon,
} from "../../../../utils/portfolio/portfolioServiceIcons";

import {
    SERVICE_LIMITS,
} from "../../../../utils/portfolio/portfolioServicesConfig";

const ITEM_CLASSES = {
    list: "p-3 sm:p-4",
    cards: "rounded-2xl border border-border bg-muted p-3 sm:p-5",
    icons: "rounded-2xl px-2 py-3 sm:px-3",
};

const ICON_CLASSES = {
    list: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:h-12 sm:w-12",
    cards: "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent",
    icons: "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-accent-border bg-accent-soft text-accent sm:h-16 sm:w-16",
};

const actionClass =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover hover:text-accent disabled:opacity-30";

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

    const isList = layout === "list";
    const isIconGrid = layout === "icons";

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
            className={`min-w-0 ${ITEM_CLASSES[layout]} ${
                isEditing && !isItemEditing
                    ? "cursor-grab active:cursor-grabbing"
                    : ""
            }`}
        >

            {/* Кнопки керування */}

            {isEditing && (

                <div className="mb-2 flex items-center justify-end gap-1">

                    {!item.visible && (

                        <span className="mr-auto text-[10px] text-warning">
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

            <div className={`flex ${
                isList
                    ? "items-start gap-3"
                    : isIconGrid
                        ? "flex-col items-center gap-3 text-center"
                        : "flex-col items-start gap-3"
            }`}>

                {/* Іконка */}

                {isItemEditing ? (

                    <ServiceIconPicker
                        value={item.icon}
                        className={ICON_CLASSES[layout]}
                        onChange={(icon) =>
                            controls.onChange(
                                item.id,
                                { icon }
                            )
                        }
                    />

                ) : Icon ? (

                    <span className={ICON_CLASSES[layout]}>

                        <Icon
                            size={isIconGrid ? 30 : 23}
                            strokeWidth={1.7}
                            aria-hidden="true"
                        />

                    </span>

                ) : null}

                {/* Назва та опис */}

                <div className="min-w-0 w-full flex-1">

                    {isItemEditing ? (

                        <div className="space-y-2">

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
                                className={`h-10 w-full rounded-lg border bg-input px-2.5 text-sm text-primary outline-none placeholder:text-placeholder focus:border-accent ${
                                    invalid
                                        ? "border-danger"
                                        : "border-border"
                                } ${
                                    isIconGrid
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
                                className={`w-full resize-y rounded-lg border border-border bg-input px-2.5 py-2 text-xs text-primary outline-none placeholder:text-placeholder focus:border-accent ${
                                    isIconGrid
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

                            <h3 className="break-words text-sm font-semibold text-primary">

                                {item.name}

                            </h3>

                            {item.description && (

                                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-secondary sm:text-sm">

                                    {item.description}

                                </p>

                            )}

                        </>

                    )}

                </div>

            </div>

            {/* Додаткові налаштування під час редагування послуги */}

            {isItemEditing && (

                <div className="mt-2 flex flex-wrap items-center justify-end gap-1">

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