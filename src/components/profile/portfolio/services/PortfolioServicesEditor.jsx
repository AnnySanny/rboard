import {
    useState,
    useRef,
    useCallback,
} from "react";

import {
    Plus,
    List,
    LayoutGrid,
    Grid3X3,
    Save,
} from "lucide-react";

import Modal from "../../../ui/Modal";

import PortfolioServiceEditorItem from "./PortfolioServiceEditorItem";

import {
    SERVICE_LIMITS,
    SERVICE_LAYOUTS,
    createPortfolioServices,
    createPortfolioService,
} from "../../../../utils/portfolio/portfolioServicesConfig";

const LAYOUT_ICONS = {
    list: List,
    cards: LayoutGrid,
    icons: Grid3X3,
};

export default function PortfolioServicesEditor({
    initialValue,
    onSave,
    onClose,
}) {

    const [draft, setDraft] = useState(
        () => initialValue || createPortfolioServices()
    );

    const [saving, setSaving] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const [draggingId, setDraggingId] = useState(null);

    const dragIdRef = useRef(null);

    const handleClose = useCallback(() => {
        if (!saving) {
            onClose();
        }
    }, [saving, onClose]);

    /* Налаштування блоку */

    const changeField = (key, value) => {

        setDraft((previous) => ({
            ...previous,
            [key]: value,
        }));

    };

    /* Додавання послуги */

    const addService = () => {

        const newService = createPortfolioService();

        setDraft((previous) => {

            if (
                previous.items.length >= SERVICE_LIMITS.maxItems
            ) {
                return previous;
            }

            return {
                ...previous,
                items: [
                    ...previous.items,
                    newService,
                ],
            };

        });

    };

    /* Редагування послуги */

    const updateService = (id, changes) => {

        setDraft((previous) => ({
            ...previous,
            items: previous.items.map((item) =>
                item.id === id
                    ? { ...item, ...changes }
                    : item
            ),
        }));

    };

    /* Видалення послуги */

    const removeService = (id) => {

        setDraft((previous) => ({
            ...previous,
            items: previous.items.filter(
                (item) => item.id !== id
            ),
        }));

    };

    /* Зміна порядку */

    const moveService = (id, targetIndex) => {

        setDraft((previous) => {

            const sourceIndex =
                previous.items.findIndex(
                    (item) => item.id === id
                );

            if (
                sourceIndex === -1 ||
                targetIndex < 0 ||
                targetIndex >= previous.items.length ||
                sourceIndex === targetIndex
            ) {
                return previous;
            }

            const items = [...previous.items];

            const [movedItem] = items.splice(
                sourceIndex,
                1
            );

            items.splice(targetIndex, 0, movedItem);

            return {
                ...previous,
                items,
            };

        });

    };

    /* Перетягування */

    const handleDragStart = (event, id) => {

        dragIdRef.current = id;
        setDraggingId(id);

        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);

    };

    const handleDragEnd = () => {

        dragIdRef.current = null;
        setDraggingId(null);

    };

    const handleDragOver = (event) => {

        if (!dragIdRef.current || saving) return;

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

    };

    const handleDrop = (event, targetIndex) => {

        if (!dragIdRef.current || saving) return;

        event.preventDefault();

        moveService(
            dragIdRef.current,
            targetIndex
        );

        handleDragEnd();

    };

    /* Збереження */

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (saving) return;

        setSubmitted(true);
        setError("");

        const hasInvalidItems = draft.items.some(
            (item) => !item.name.trim()
        );

        if (hasInvalidItems) {

            setError(
                "Заповніть назви всіх послуг."
            );

            return;
        }

        const cleanedData = {
            title: draft.title.trim() || "Послуги",
            layout: draft.layout,

            items: draft.items.map((item) => ({
                id: item.id,
                name: item.name.trim(),
                description: item.description.trim(),
                icon: item.icon,
                visible: item.visible,
            })),
        };

        try {

            setSaving(true);

            await onSave(cleanedData);

        } catch (error) {

            console.error(
                "Помилка збереження послуг:",
                error
            );

            setError(
                "Не вдалося зберегти зміни."
            );

        } finally {

            setSaving(false);

        }

    };

    return (
        <Modal
            isOpen
            onClose={handleClose}
            panelClassName="max-w-3xl"
        >

            <form
                noValidate
                onSubmit={handleSubmit}
                className="space-y-6"
            >

                {/* Заголовок */}

                <div className="pr-10">

                    <h2 className="text-xl font-bold text-primary sm:text-2xl">

                        Редагування послуг

                    </h2>

                </div>

                {/* Назва блоку */}

                <label className="block">

                    <span className="mb-2 block text-sm font-semibold text-secondary">

                        Заголовок блоку

                    </span>

                    <input
                        value={draft.title}
                        disabled={saving}
                        maxLength={SERVICE_LIMITS.title}
                        placeholder="Послуги"
                        onChange={(event) =>
                            changeField(
                                "title",
                                event.target.value
                            )
                        }
                        className="h-12 w-full rounded-xl border border-border bg-input px-4 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/15"
                    />

                </label>

                {/* Вибір оформлення */}

                <div>

                    <h3 className="mb-3 text-sm font-semibold text-secondary">

                        Вигляд блоку

                    </h3>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3">

                        {SERVICE_LAYOUTS.map((layout) => {

                            const Icon =
                                LAYOUT_ICONS[layout.value];

                            const active =
                                draft.layout === layout.value;

                            return (

                                <button
                                    key={layout.value}
                                    type="button"
                                    disabled={saving}
                                    aria-pressed={active}
                                    onClick={() =>
                                        changeField(
                                            "layout",
                                            layout.value
                                        )
                                    }
                                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-3 transition sm:rounded-2xl sm:p-5 ${
                                        active
                                            ? "border-accent bg-accent-soft text-accent ring-1 ring-accent"
                                            : "border-border bg-muted text-secondary hover:border-accent-border hover:text-accent"
                                    }`}
                                >

                                    <Icon
                                        size={27}
                                        strokeWidth={1.7}
                                    />

                                    <span className="text-xs font-semibold sm:text-sm">

                                        {layout.label}

                                    </span>

                                </button>

                            );
                        })}

                    </div>

                </div>

                {/* Список послуг */}

                <div className="space-y-3">

                    <div className="flex items-center justify-between gap-3">

                        <h3 className="text-sm font-semibold text-primary">

                            Мої послуги

                        </h3>

                        <span className="text-xs text-tertiary">

                            {draft.items.length}/{SERVICE_LIMITS.maxItems}

                        </span>

                    </div>

                    {draft.items.map((item, index) => (

                        <PortfolioServiceEditorItem
                            key={item.id}
                            item={item}
                            index={index}
                            total={draft.items.length}
                            disabled={saving}

                            invalid={
                                submitted &&
                                !item.name.trim()
                            }

                            dragging={
                                draggingId === item.id
                            }

                            onChange={(changes) =>
                                updateService(
                                    item.id,
                                    changes
                                )
                            }

                            onRemove={() =>
                                removeService(item.id)
                            }

                            onMoveUp={() =>
                                moveService(
                                    item.id,
                                    index - 1
                                )
                            }

                            onMoveDown={() =>
                                moveService(
                                    item.id,
                                    index + 1
                                )
                            }

                            onDragStart={(event) =>
                                handleDragStart(
                                    event,
                                    item.id
                                )
                            }

                            onDragEnd={handleDragEnd}

                            onDragOver={handleDragOver}

                            onDrop={(event) =>
                                handleDrop(
                                    event,
                                    index
                                )
                            }
                        />

                    ))}

                    {draft.items.length < SERVICE_LIMITS.maxItems && (

                        <button
                            type="button"
                            disabled={saving}
                            onClick={addService}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-accent-border bg-accent-soft px-4 py-4 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent/10 disabled:opacity-50"
                        >

                            <Plus size={19} />

                            Додати послугу

                        </button>

                    )}

                </div>

                {/* Помилка */}

                {error && (

                    <div
                        role="alert"
                        className="rounded-xl border border-danger-border bg-danger-soft p-3 text-sm text-danger"
                    >

                        {error}

                    </div>

                )}

                {/* Кнопки */}

                <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">

                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleClose}
                        className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-secondary transition hover:bg-hover disabled:opacity-50"
                    >

                        Скасувати

                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-on-brand transition hover:bg-brand-hover disabled:opacity-50"
                    >

                        <Save size={17} />

                        {saving
                            ? "Збереження..."
                            : "Застосувати зміни"}

                    </button>

                </div>

            </form>

        </Modal>
    );
}