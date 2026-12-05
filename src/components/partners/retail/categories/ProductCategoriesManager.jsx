import { useEffect, useState } from "react";

import {
    collection,
    doc,
    getDocs,
    query,
    where,
    setDoc,
    updateDoc,
    serverTimestamp,
} from "firebase/firestore";

import {
    Settings,
    Plus,
    Pencil,
    Trash2,
    Folder,
    Check,
    X,
    LoaderCircle,
} from "lucide-react";

import Swal from "sweetalert2";
import { db } from "../../../../firebase";

const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

export default function ProductCategoriesManager({
    partnerUid,
    value = null,
    onChange,
    disabled = false,
    allowManage = true,
}) {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [managerOpen, setManagerOpen] = useState(false);
    const [categoryName, setCategoryName] = useState("");
    const [editingId, setEditingId] = useState(null);

    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");

    // Завантаження категорій партнера
    useEffect(() => {
        if (!partnerUid) {
            setCategories([]);
            setLoading(false);
            return;
        }

        let active = true;

        const loadCategories = async () => {
            setLoading(true);
            setLoadError("");

            try {
                const snapshot = await getDocs(
                    query(
                        collection(
                            db,
                            "partners",
                            partnerUid,
                            "categories"
                        ),
                        where("active", "==", true)
                    )
                );

                if (!active) return;

                const receivedCategories = snapshot.docs.map(
                    (item) => ({
                        id: item.id,
                        name: item.data().name,
                    })
                );

                setCategories(receivedCategories);
            } catch (error) {
                console.error(
                    "Помилка завантаження категорій:",
                    error
                );

                if (active) {
                    setLoadError(
                        "Не вдалося завантажити категорії."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadCategories();

        return () => {
            active = false;
        };
    }, [partnerUid]);

    const sortedCategories = [...categories].sort(
        (first, second) =>
            first.name.localeCompare(second.name, "uk")
    );

    const resetEditor = () => {
        setCategoryName("");
        setEditingId(null);
        setError("");
    };

    // Створення або перейменування категорії
    const handleSaveCategory = async () => {
        if (
            saving ||
            disabled ||
            loading ||
            loadError ||
            !partnerUid
        ) return;

        const name = categoryName.trim();

        setError("");

        if (name.length < 2 || name.length > 60) {
            setError(
                "Назва повинна містити від 2 до 60 символів."
            );
            return;
        }

        const alreadyExists = categories.some(
            (category) =>
                category.id !== editingId &&
                category.name.toLocaleLowerCase("uk-UA") ===
                name.toLocaleLowerCase("uk-UA")
        );

        if (alreadyExists) {
            setError("Така категорія вже існує.");
            return;
        }

        setSaving(true);

        try {
            // Редагування наявної категорії
            if (editingId) {
                const categoryRef = doc(
                    db,
                    "partners",
                    partnerUid,
                    "categories",
                    editingId
                );

                await updateDoc(categoryRef, {
                    name,
                    updatedAt: serverTimestamp(),
                });

                const updatedCategory = {
                    id: editingId,
                    name,
                };

                setCategories((previous) =>
                    previous.map((category) =>
                        category.id === editingId
                            ? updatedCategory
                            : category
                    )
                );

                if (value?.id === editingId) {
                    onChange?.(updatedCategory);
                }
            } else {
                // Створення нової категорії
                const categoryRef = doc(
                    collection(
                        db,
                        "partners",
                        partnerUid,
                        "categories"
                    )
                );

                await setDoc(categoryRef, {
                    name,
                    active: true,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });

                const newCategory = {
                    id: categoryRef.id,
                    name,
                };

                setCategories((previous) => [
                    ...previous,
                    newCategory,
                ]);

                // Автоматично вибираємо створену категорію
                onChange?.(newCategory);
            }

            resetEditor();
        } catch (error) {
            console.error(
                "Помилка збереження категорії:",
                error
            );

            setError("Не вдалося зберегти категорію.");
        } finally {
            setSaving(false);
        }
    };

    // Редагування категорії
    const handleEditCategory = (category) => {
        setEditingId(category.id);
        setCategoryName(category.name);
        setError("");
    };

    // Видалення категорії зі списку доступних
    const handleDeleteCategory = async (category) => {
        if (saving || disabled || !partnerUid) return;

        setSaving(true);
        setError("");

        try {
            const result = await Swal.fire({
                icon: "warning",
                title: "Видалити категорію?",
                text: `Категорія «${category.name}» більше не буде доступною для вибору. Створені товари залишаться.`,
                showCancelButton: true,
                confirmButtonText: "Видалити",
                cancelButtonText: "Скасувати",
                confirmButtonColor: "#dc2626",
                cancelButtonColor: "#64748b",
                reverseButtons: true,
            });

            if (!result.isConfirmed) return;

            await updateDoc(
                doc(
                    db,
                    "partners",
                    partnerUid,
                    "categories",
                    category.id
                ),
                {
                    active: false,
                    updatedAt: serverTimestamp(),
                }
            );

            setCategories((previous) =>
                previous.filter(
                    (item) => item.id !== category.id
                )
            );

            if (value?.id === category.id) {
                onChange?.(null);
            }

            if (editingId === category.id) {
                resetEditor();
            }
        } catch (error) {
            console.error(
                "Помилка видалення категорії:",
                error
            );

            setError("Не вдалося видалити категорію.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-w-0">

            <label
                htmlFor="productCategory"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
            >
                Категорія товару *
            </label>

            {/* Вибір категорії */}
            <div className="flex items-center gap-2">

                <select
                    id="productCategory"
                    value={value?.id || ""}
                    disabled={
                        loading ||
                        saving ||
                        disabled ||
                        Boolean(loadError)
                    }
                    onChange={(event) => {
                        const category = categories.find(
                            (item) =>
                                item.id === event.target.value
                        );

                        onChange?.(category || null);
                    }}
                    className={`${inputClass} flex-1`}
                >
                    <option value="">
                        {loading
                            ? "Завантаження категорій..."
                            : "Оберіть категорію"}
                    </option>

                    {sortedCategories.map((category) => (
                        <option
                            key={category.id}
                            value={category.id}
                        >
                            {category.name}
                        </option>
                    ))}
                </select>
                {allowManage && (
                    <button
                        type="button"
                        disabled={
                            loading ||
                            disabled ||
                            saving ||
                            Boolean(loadError)
                        }
                        onClick={() =>
                            setManagerOpen((previous) => !previous)
                        }
                        aria-label="Керування категоріями"
                        aria-expanded={managerOpen}
                        title="Керування категоріями"
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition disabled:opacity-50 ${managerOpen
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100"
                            }`}
                    >
                        <Settings size={20} />
                    </button>
                )}

            </div>

            {loadError && (
                <p className="mt-2 text-xs font-medium text-red-500">
                    {loadError}
                </p>
            )}

            {allowManage &&
                !loading &&
                !loadError &&
                categories.length === 0 &&
                !managerOpen && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setManagerOpen(true)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline disabled:opacity-50"
                    >
                        <Plus size={15} />
                        Створити першу категорію
                    </button>
                )}

            {/* Управління категоріями */}
            {allowManage && managerOpen && (
                <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">

                    {/* Заголовок */}
                    <div className="mb-4 flex items-center justify-between">

                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                Мої категорії
                            </h3>

                            <p className="mt-0.5 text-xs text-slate-400">
                                Керуйте категоріями своїх товарів
                            </p>
                        </div>

                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-bold text-blue-600">
                            {categories.length}
                        </span>

                    </div>

                    {/* Додавання та редагування */}
                    <div className="flex items-center gap-2">

                        <input
                            type="text"
                            value={categoryName}
                            maxLength={60}
                            disabled={saving || disabled}
                            onChange={(event) => {
                                setCategoryName(event.target.value);
                                setError("");
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    handleSaveCategory();
                                }
                            }}
                            placeholder={
                                editingId
                                    ? "Нова назва категорії"
                                    : "Назва категорії"
                            }
                            aria-label="Назва категорії"
                            className={inputClass}
                        />

                        <button
                            type="button"
                            disabled={
                                saving ||
                                disabled ||
                                categoryName.trim().length < 2
                            }
                            onClick={handleSaveCategory}
                            className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-50 sm:px-4"
                        >
                            {saving ? (
                                <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : editingId ? (
                                <Check size={17} />
                            ) : (
                                <Plus size={17} />
                            )}

                            {editingId
                                ? "Зберегти"
                                : "Додати"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                disabled={saving || disabled}
                                onClick={resetEditor}
                                aria-label="Скасувати редагування"
                                className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600 transition hover:bg-slate-300 disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        )}

                    </div>

                    {error && (
                        <p
                            role="alert"
                            className="mt-2 text-xs font-medium text-red-500"
                        >
                            {error}
                        </p>
                    )}

                    {/* Список категорій */}
                    <div className="mt-4 max-h-[260px] space-y-2 overflow-y-auto overscroll-contain pr-1">

                        {sortedCategories.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-center">

                                <Folder
                                    size={26}
                                    className="mx-auto text-slate-300"
                                />

                                <p className="mt-2 text-xs text-slate-400">
                                    Ви ще не створили жодної категорії
                                </p>

                            </div>
                        ) : (
                            sortedCategories.map((category) => (
                                <div
                                    key={category.id}
                                    className={`flex items-center gap-2 rounded-xl border p-2.5 transition ${editingId === category.id
                                        ? "border-blue-300 bg-blue-50"
                                        : "border-slate-200 bg-white"
                                        }`}
                                >

                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <Folder size={18} />
                                    </div>

                                    <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-700">
                                        {category.name}
                                    </span>

                                    <button
                                        type="button"
                                        disabled={saving || disabled}
                                        onClick={() =>
                                            handleEditCategory(category)
                                        }
                                        aria-label={`Редагувати ${category.name}`}
                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-blue-600 transition hover:bg-blue-100 disabled:opacity-50"
                                    >
                                        <Pencil size={16} />
                                    </button>

                                    <button
                                        type="button"
                                        disabled={saving || disabled}
                                        onClick={() =>
                                            handleDeleteCategory(category)
                                        }
                                        aria-label={`Видалити ${category.name}`}
                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-100 disabled:opacity-50"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                </div>
                            ))
                        )}

                    </div>

                </div>
            )}

        </div>
    );
}