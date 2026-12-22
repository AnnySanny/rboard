import { useState, useRef, useEffect } from "react";

import {
    ListChecks,
    Pencil,
    Check,
    Plus,
    List,
    LayoutGrid,
    Grid3X3,
} from "lucide-react";

import PortfolioServicesDisplay from "./services/PortfolioServicesDisplay";
import usePortfolioServices from "../../../hooks/usePortfolioServices";

import {
    showPortfolioServicesToast,
} from "../../../utils/portfolio/portfolioServicesStorage";
import {
    SERVICE_LIMITS,
    SERVICE_LAYOUTS,
    createPortfolioService,
} from "../../../utils/portfolio/portfolioServicesConfig";

const LAYOUT_ICONS = {
    list: List,
    cards: LayoutGrid,
    icons: Grid3X3,
};

export default function PortfolioServices({
    profileUid,
    isOwner = false,
}) {

    const {
        data,
        draft,
        setDraft,
        restoredDraft,

        loading,
        saving,
        loadError,
        hasConflict,

        beginDraft,
        saveServices,
        discardDraft,
        reload,

    } = usePortfolioServices(profileUid, isOwner);

    const [editingIds, setEditingIds] = useState([]);
    const [invalidIds, setInvalidIds] = useState([]);
    useEffect(() => {

        if (!restoredDraft) return;

        setEditingIds(
            restoredDraft.items
                .filter((item) => !item.name.trim())
                .map((item) => item.id)
        );

    }, [restoredDraft]);
    const dragIdRef = useRef(null);

    const isEditing = isOwner && draft !== null;

    const currentData = isEditing ? draft : data;

    /* Початок редагування */

    const startEditing = () => {

        if (beginDraft()) {

            setEditingIds([]);
            setInvalidIds([]);

        }

    };

    /* Зміна налаштувань блоку */

    const changeField = (key, value) => {

        setDraft((previous) =>
            previous
                ? {
                    ...previous,
                    [key]: value,
                }
                : previous
        );

    };

    /* Додавання послуги */

    const addService = () => {

        if (
            !draft ||
            draft.items.length >= SERVICE_LIMITS.maxItems
        ) {
            return;
        }

        const newService = createPortfolioService(
            draft.defaultIconColor || "accent"
        );

        setDraft((previous) => ({
            ...previous,
            items: [
                ...previous.items,
                newService,
            ],
        }));

        // Нова послуга одразу доступна для редагування.

        setEditingIds((previous) => [
            ...previous,
            newService.id,
        ]);
        showPortfolioServicesToast(
            "info",
            "Послугу додано до чернетки"
        );
    };

    /* Редагування послуги */

    const updateService = (id, changes) => {

        setDraft((previous) => ({

            ...previous,

            defaultIconColor:
                changes.iconColor ||
                previous.defaultIconColor ||
                "accent",

            items: previous.items.map((item) =>
                item.id === id
                    ? { ...item, ...changes }
                    : item
            ),

        }));

        if (
            typeof changes.name === "string" &&
            changes.name.trim()
        ) {
            setInvalidIds((previous) =>
                previous.filter(
                    (itemId) => itemId !== id
                )
            );
        }

    };

    /* Відкриття або завершення редагування послуги */

    const toggleItemEditing = (id) => {

        const item = draft.items.find(
            (item) => item.id === id
        );

        if (!item) return;

        if (editingIds.includes(id)) {

            if (!item.name.trim()) {

                setInvalidIds((previous) => [
                    ...new Set([...previous, id]),
                ]);
                showPortfolioServicesToast(
                    "warning",
                    "Вкажіть назву послуги"
                );
                return;

            }

            setEditingIds((previous) =>
                previous.filter(
                    (itemId) => itemId !== id
                )
            );
            showPortfolioServicesToast(
                "success",
                "Послугу оновлено у чернетці"
            );
        } else {

            setEditingIds((previous) => [
                ...previous,
                id,
            ]);

        }

    };

    /* Видалення послуги */

    const removeService = (id) => {

        setDraft((previous) => ({
            ...previous,
            items: previous.items.filter(
                (item) => item.id !== id
            ),
        }));

        setEditingIds((previous) =>
            previous.filter(
                (itemId) => itemId !== id
            )
        );

        setInvalidIds((previous) =>
            previous.filter(
                (itemId) => itemId !== id
            )
        );
        showPortfolioServicesToast(
            "info",
            "Послугу видалено з чернетки"
        );
    };

    /* Зміна порядку послуг */

    const moveService = (id, targetIndex) => {

        setDraft((previous) => {

            if (!previous) return previous;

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

        if (!isEditing) return;

        dragIdRef.current = id;

        event.dataTransfer.effectAllowed = "move";

        event.dataTransfer.setData(
            "text/plain",
            id
        );

    };

    const handleDragEnd = () => {

        dragIdRef.current = null;

    };

    const handleDragOver = (event) => {

        if (!dragIdRef.current) return;

        event.preventDefault();

        event.dataTransfer.dropEffect = "move";

    };

    const handleDrop = (event, index) => {

        if (!dragIdRef.current) return;

        event.preventDefault();

        moveService(
            dragIdRef.current,
            index
        );

        handleDragEnd();

    };

    /* Збереження всього блоку */

    const handleSave = async (overwrite = false) => {

        if (
            !draft ||
            !isOwner ||
            saving ||
            loading
        ) {
            return;
        }

        const invalid = draft.items
            .filter((item) => !item.name.trim())
            .map((item) => item.id);

        if (invalid.length) {

            setInvalidIds(invalid);

            setEditingIds((previous) => [
                ...new Set([
                    ...previous,
                    ...invalid,
                ]),
            ]);

            showPortfolioServicesToast(
                "warning",
                "Заповніть назви всіх послуг"
            );

            return;

        }

        const success = await saveServices(
            draft,
            overwrite === true
        );

        if (success) {

            setEditingIds([]);
            setInvalidIds([]);

            dragIdRef.current = null;

        }

    };

    /* Керування елементами */

    const controls = isEditing
        ? {
            editingIds,
            invalidIds,
            onChange: updateService,
            onRemove: removeService,
            onToggleEdit: toggleItemEditing,
            onMove: moveService,
            onDragStart: handleDragStart,
            onDragEnd: handleDragEnd,
            onDragOver: handleDragOver,
            onDrop: handleDrop,
        }
        : null;

    const canAdd =
        isEditing &&
        !saving &&
        draft.items.length < SERVICE_LIMITS.maxItems;

    return (
        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-8">
            <fieldset
                disabled={saving}
                className="min-w-0"
            >
                {/* Заголовок */}

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <div className="flex min-w-0 flex-1 items-center gap-2">

                        <ListChecks
                            size={20}
                            strokeWidth={1.8}
                            className="shrink-0 text-accent"
                        />

                        {isEditing ? (

                            <input
                                value={draft.title}
                                maxLength={SERVICE_LIMITS.title}
                                aria-label="Заголовок блоку послуг"
                                placeholder="Послуги"
                                onChange={(event) =>
                                    changeField(
                                        "title",
                                        event.target.value
                                    )
                                }
                                className="h-9 min-w-0 w-full rounded-lg border border-border bg-input px-2 text-base font-medium text-primary outline-none focus:border-accent sm:text-lg"
                            />

                        ) : (

                            <h2 className="min-w-0 break-words text-base font-medium text-primary sm:text-lg">

                                {data.title}

                            </h2>

                        )}

                    </div>

                    <div className="flex shrink-0 items-center gap-2">

                        {isOwner && (

                            <span className="rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-[10px] font-semibold text-accent sm:text-xs">

                                Партнерський блок

                            </span>

                        )}

                        {isOwner && (

                            <>

                                {/* Додати */}

                                {isEditing && (

                                    <button
                                        type="button"
                                        disabled={!canAdd}
                                        onClick={addService}
                                        aria-label="Додати послугу"
                                        title="Додати послугу"
                                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition hover:border-accent disabled:opacity-40"
                                    >

                                        <Plus size={19} />

                                    </button>

                                )}

                                {/* Редагувати або зберегти */}

                                <button
                                    disabled={
                                        saving ||
                                        loading ||
                                        (!isEditing && Boolean(loadError))
                                    }
                                    type="button"
                                    onClick={
                                        isEditing
                                            ? handleSave
                                            : startEditing
                                    }
                                    aria-label={
                                        isEditing
                                            ? "Зберегти зміни"
                                            : "Редагувати послуги"
                                    }
                                    title={
                                        isEditing
                                            ? "Зберегти зміни"
                                            : "Редагувати послуги"
                                    }
                                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${isEditing
                                        ? "border-success-border bg-success-soft text-success hover:border-success"
                                        : "border-accent-border bg-accent-soft text-accent hover:border-accent"
                                        }`}
                                >

                                    {isEditing ? (

                                        <Check size={20} />

                                    ) : (

                                        <Pencil size={16} />

                                    )}

                                </button>

                            </>

                        )}

                    </div>

                </div>

                {/* Вибір вигляду */}

                {isEditing && (

                    <div className="mt-5 border-b border-border pb-5">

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
                                        aria-pressed={active}
                                        onClick={() =>
                                            changeField(
                                                "layout",
                                                layout.value
                                            )
                                        }
                                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-semibold transition sm:gap-2 sm:text-sm ${active
                                            ? "border-accent bg-accent-soft text-accent"
                                            : "border-border bg-muted text-secondary hover:border-accent-border"
                                            }`}
                                    >

                                        <Icon
                                            size={18}
                                            strokeWidth={1.8}
                                            className="shrink-0"
                                        />

                                        {layout.label}

                                    </button>

                                );

                            })}

                        </div>

                    </div>

                )}
                {isEditing && hasConflict && (

                    <div className="mt-4 rounded-xl border border-warning-border bg-warning-soft p-4">

                        <p className="text-sm font-semibold text-warning">

                            Доступна новіша версія послуг

                        </p>

                        <p className="mt-1 text-xs leading-5 text-secondary">

                            Послуги були змінені після створення
                            цієї чернетки. Оберіть, яку версію залишити.

                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">

                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => {

                                    if (discardDraft()) {

                                        setEditingIds([]);
                                        setInvalidIds([]);

                                    }

                                }}
                                className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-secondary"
                            >

                                Використати новішу версію

                            </button>

                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSave(true)}
                                className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-on-brand"
                            >

                                Зберегти мою чернетку

                            </button>

                        </div>

                    </div>

                )}
                {/* Відображення та редагування послуг */}

                <div className="mt-5">

                    {loading && !isEditing ? (

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                            {[1, 2, 3].map((item) => (

                                <div
                                    key={item}
                                    className="h-28 animate-pulse rounded-2xl bg-muted"
                                />

                            ))}

                        </div>

                    ) : loadError && !isEditing ? (

                        <div className="rounded-2xl border border-border bg-muted p-5 text-center">

                            <p className="text-sm text-secondary">

                                {loadError}

                            </p>

                            <button
                                type="button"
                                onClick={reload}
                                className="mt-3 text-sm font-semibold text-accent hover:underline"
                            >

                                Спробувати ще раз

                            </button>

                        </div>

                    ) : (

                        <PortfolioServicesDisplay
                            data={currentData}
                            controls={controls}
                        />

                    )}

                </div>

                {/* Нижні кнопки */}

                {isEditing && (

                    <div className="mt-5 space-y-3 border-t border-border pt-4">

                        {invalidIds.length > 0 && (

                            <p
                                role="alert"
                                className="text-sm text-danger"
                            >

                                Заповніть назви всіх послуг.

                            </p>

                        )}

                        <div className="flex flex-wrap items-center gap-2">

                            <span className="mr-auto text-xs text-tertiary">

                                {draft.items.length}/{SERVICE_LIMITS.maxItems}

                            </span>

                            <button
                                type="button"
                                disabled={!canAdd}

                                onClick={addService}

                                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition hover:border-accent disabled:opacity-40 sm:flex-none"
                            >

                                <Plus size={17} />

                                Додати

                            </button>

                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || loading}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition hover:bg-brand-hover sm:flex-none"
                            >

                                <Check size={17} />

                                {saving ? "Збереження..." : "Зберегти"}

                            </button>

                        </div>

                    </div>

                )}
            </fieldset>
        </section>
    );
}