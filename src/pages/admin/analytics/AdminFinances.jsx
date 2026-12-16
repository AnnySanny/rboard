import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    useRef,
    useLayoutEffect,
    lazy,
    Suspense,
} from "react";

import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Plus,
    Pencil,
    Trash2,
    RefreshCw,
    CalendarDays,
    X,
    Loader2,
    Search,
    ChartNoAxesCombined,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

import {
    collection,
    addDoc,
    doc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
} from "firebase/firestore";

import Swal from "sweetalert2";

import { auth, db } from "../../../firebase";
import {
    FINANCE_COLLECTION,
    loadFinances,
    invalidateFinancesCache,
    calculateFinanceTotals,
} from "../../../utils/cache/adminFinancesCache";

const AdminFinancesAnalytics = lazy(() =>
    import("../../../components/admin/analytics/AdminFinancesAnalytics")
);
const MAX_AMOUNT_KOP = 1000000000;

const DEFAULT_CATEGORIES = {
    expense: [
        "Firebase",
        "Netlify",
        "Cloudinary",
        "Домен",
        "Конкурси",
        "Реклама",
        "Розробка",
        "Інше",
    ],
    income: [
        "Партнерство",
        "Підписки",
        "Просування оголошень",
        "Спонсорство",
        "Реклама",
        "Інше",
    ],
};

const formatMoney = (amountKop = 0) =>
    new Intl.NumberFormat("uk-UA", {
        style: "currency",
        currency: "UAH",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amountKop / 100);

const formatDate = (timestamp) => {
    if (!timestamp?.toDate) {
        return "—";
    }

    return timestamp.toDate().toLocaleString("uk-UA", {
        timeZone: "Europe/Kyiv",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getMonthKey = (date) => {
    const parts = new Intl.DateTimeFormat("uk-UA", {
        timeZone: "Europe/Kyiv",
        year: "numeric",
        month: "2-digit",
    }).formatToParts(date);

    const year = parts.find(
        (part) => part.type === "year"
    )?.value;

    const month = parts.find(
        (part) => part.type === "month"
    )?.value;

    return `${year}-${month}`;
};

const formatMonth = (monthKey) => {
    return new Date(`${monthKey}-15T12:00:00Z`)
        .toLocaleDateString("uk-UA", {
            timeZone: "Europe/Kyiv",
            month: "long",
            year: "numeric",
        });
};

const parseAmount = (value) => {
    const normalized = value.trim().replace(",", ".");

    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
        return null;
    }

    const [whole, fraction = ""] = normalized.split(".");

    const amountKop =
        Number(whole) * 100 +
        Number(fraction.padEnd(2, "0"));

    if (
        !Number.isSafeInteger(amountKop) ||
        amountKop <= 0 ||
        amountKop > MAX_AMOUNT_KOP
    ) {
        return null;
    }

    return amountKop;
};

const showToast = (icon, title) => {
    Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
        toast: true,
        position: "top-end",
        icon,
        title,
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
    });
};

const AdminFinances = () => {
    const [financeData, setFinanceData] = useState(null);

    const operations = useMemo(
        () => financeData?.operations || [],
        [financeData]
    );

    const requestVersionRef = useRef(0);

    const adminUid = auth.currentUser?.uid;

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [type, setType] = useState("expense");
    const [category, setCategory] = useState("");
    const [amount, setAmount] = useState("");

    const [editingId, setEditingId] = useState(null);

    const [selectedPeriod, setSelectedPeriod] =
        useState("all");

    const [selectedType, setSelectedType] =
        useState("all");
    const [search, setSearch] = useState("");

    const [pageSize, setPageSize] = useState("10");
    const [showAnalytics, setShowAnalytics] =
        useState(false);
    const historyRef = useRef(null);

    const [historyMinHeight, setHistoryMinHeight] =
        useState(0);
    const normalizedSearch = search
        .trim()
        .toLocaleLowerCase("uk-UA");

    // Для глобального пошуку та фільтрації
    // необхідна повна історія операцій
    const requestedLimit =
        showAnalytics ||
            normalizedSearch ||
            selectedPeriod !== "all" ||
            selectedType !== "all" ||
            pageSize === "all"
            ? Infinity
            : Number(pageSize);

    // Завантаження операцій із кешем
    const loadOperations = useCallback(
        async (force = false) => {
            const requestVersion =
                ++requestVersionRef.current;

            setLoading(true);
            setError("");

            try {
                if (force) {
                    invalidateFinancesCache(adminUid);
                }

                const data = await loadFinances(
                    adminUid,
                    requestedLimit
                );

                // Ігноруємо застарілі запити
                if (
                    requestVersion !==
                    requestVersionRef.current
                ) {
                    return;
                }

                if (
                    auth.currentUser?.uid !== adminUid
                ) {
                    return;
                }

                setFinanceData(data);
            } catch (error) {
                if (
                    requestVersion !==
                    requestVersionRef.current
                ) {
                    return;
                }

                console.error(
                    "Помилка завантаження фінансів:",
                    error
                );

                setError(
                    "Не вдалося завантажити фінансові операції."
                );
            } finally {
                if (
                    requestVersion ===
                    requestVersionRef.current
                ) {
                    setLoading(false);
                }
            }
        },
        [adminUid, requestedLimit]
    );

    useEffect(() => {
        loadOperations();

        return () => {
            requestVersionRef.current += 1;
        };
    }, [loadOperations]);
    // Доступні категорії
    const categories = useMemo(() => {
        const existingCategories = operations
            .filter((operation) => operation.type === type)
            .map((operation) => operation.category)
            .filter(Boolean);

        return [
            ...new Set([
                ...DEFAULT_CATEGORIES[type],
                ...existingCategories,
            ]),
        ].sort((a, b) => a.localeCompare(b, "uk"));
    }, [operations, type]);

    // Доступні місяці
    const oldestAt = financeData?.oldestAt;
    const currentMonth = getMonthKey(new Date());

    const availableMonths = useMemo(() => {
        const months = [];

        const oldestMonth = oldestAt?.toDate
            ? getMonthKey(oldestAt.toDate())
            : currentMonth;

        let [year, month] = currentMonth
            .split("-")
            .map(Number);

        while (true) {
            const monthKey =
                `${year}-${String(month).padStart(2, "0")}`;

            if (monthKey < oldestMonth) {
                break;
            }

            months.push(monthKey);

            month -= 1;

            if (month === 0) {
                month = 12;
                year -= 1;
            }
        }

        return months;
    }, [oldestAt, currentMonth]);

    // Операції за вибраний період
    const periodOperations = useMemo(() => {
        if (selectedPeriod === "all") {
            return operations;
        }

        return operations.filter((operation) => {
            if (!operation.createdAt?.toDate) {
                return false;
            }

            return (
                getMonthKey(
                    operation.createdAt.toDate()
                ) === selectedPeriod
            );
        });
    }, [operations, selectedPeriod]);

    // Фінансові підсумки
    const totals = useMemo(() => {
        if (selectedPeriod === "all") {
            return financeData?.totals || {
                income: 0,
                expense: 0,
                balance: 0,
            };
        }

        return calculateFinanceTotals(periodOperations);
    }, [
        financeData,
        periodOperations,
        selectedPeriod,
    ]);

    // Фільтрація історії та глобальний пошук
    const matchingOperations = useMemo(() => {
        return periodOperations.filter((operation) => {
            // Фільтр за типом
            if (
                selectedType !== "all" &&
                operation.type !== selectedType
            ) {
                return false;
            }

            if (!normalizedSearch) {
                return true;
            }

            // Пошук за назвою категорії
            const categoryMatch = String(
                operation.category || ""
            )
                .toLocaleLowerCase("uk-UA")
                .includes(normalizedSearch);

            // Пошук за сумою
            const normalizedAmountSearch =
                normalizedSearch
                    .replace(/\s/g, "")
                    .replace(",", ".");

            const operationAmount =
                (operation.amountKop / 100).toFixed(2);

            const amountMatch =
                normalizedAmountSearch.length > 0 &&
                operationAmount.includes(
                    normalizedAmountSearch
                );

            return categoryMatch || amountMatch;
        });
    }, [
        periodOperations,
        selectedType,
        normalizedSearch,
    ]);

    // Обмеження кількості відображених записів
    const filteredOperations = useMemo(() => {
        if (pageSize === "all") {
            return matchingOperations;
        }

        return matchingOperations.slice(
            0,
            Number(pageSize)
        );
    }, [matchingOperations, pageSize]);

    // Загальна кількість відповідних операцій
    const totalMatchingOperations =
        !normalizedSearch &&
            selectedPeriod === "all" &&
            selectedType === "all"
            ? financeData?.totalCount || 0
            : matchingOperations.length;

    // Перевіряємо готовність необхідного обсягу даних
    const historyLoading =
        loading ||
        (
            !error &&
            (
                !financeData ||
                (
                    !financeData.complete &&
                    (
                        requestedLimit === Infinity ||
                        operations.length < requestedLimit
                    )
                )
            )
        );

    // Чи застосовано пошук або фільтр
    const isHistoryFiltered =
        Boolean(normalizedSearch) ||
        selectedType !== "all";

    // Збереження початкової висоти історії
    useLayoutEffect(() => {
        if (
            historyLoading ||
            isHistoryFiltered ||
            error ||
            !historyRef.current
        ) {
            return;
        }

        const element = historyRef.current;

        const updateHeight = () => {
            setHistoryMinHeight(
                Math.ceil(
                    element.getBoundingClientRect().height
                )
            );
        };

        updateHeight();

        const observer = new ResizeObserver(updateHeight);

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [
        historyLoading,
        isHistoryFiltered,
        error,
        filteredOperations.length,
    ]);
    const resetForm = () => {
        setType("expense");
        setCategory("");
        setAmount("");
        setEditingId(null);
    };

    // Додавання або редагування
    // Додавання або редагування
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || historyLoading || error) {
            return;
        }

        const uid = auth.currentUser?.uid;

        if (!uid) {
            return;
        }

        const normalizedCategory = category.trim();
        const amountKop = parseAmount(amount);

        if (
            !normalizedCategory ||
            normalizedCategory.length > 100
        ) {
            showToast(
                "warning",
                "Вкажіть коректну категорію"
            );
            return;
        }

        if (amountKop === null) {
            showToast(
                "warning",
                "Вкажіть коректну суму"
            );
            return;
        }

        setSaving(true);

        try {
            const data = {
                type,
                category: normalizedCategory,
                amountKop,
                updatedAt: serverTimestamp(),
                updatedBy: uid,
            };

            if (editingId) {
                await updateDoc(
                    doc(
                        db,
                        FINANCE_COLLECTION,
                        editingId
                    ),
                    data
                );

                showToast(
                    "success",
                    "Операцію оновлено"
                );
            } else {
                await addDoc(
                    collection(db, FINANCE_COLLECTION),
                    {
                        ...data,
                        createdAt: serverTimestamp(),
                        createdBy: uid,
                    }
                );

                showToast(
                    "success",
                    "Операцію додано"
                );
            }

            // Очищення форми
            resetForm();

            // Очищення кешу та оновлення фінансових даних
            await loadOperations(true);

        } catch (error) {
            console.error(
                "Помилка збереження операції:",
                error
            );

            showToast(
                "error",
                "Не вдалося зберегти операцію"
            );
        } finally {
            setSaving(false);
        }
    };

    // Початок редагування
    const handleEdit = (operation) => {
        setEditingId(operation.id);
        setType(operation.type);
        setCategory(operation.category);

        setAmount(
            (operation.amountKop / 100).toFixed(2)
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    // Видалення операції
    const handleDelete = async (operation) => {
        if (saving || loading || error) {
            return;
        }

        setSaving(true);

        try {
            const result = await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "warning",
                title: "Видалити операцію?",
                text:
                    `${operation.category} — ` +
                    formatMoney(operation.amountKop),
                showCancelButton: true,
                confirmButtonText: "Видалити",
                cancelButtonText: "Скасувати",
                confirmButtonColor: "#dc2626",
                cancelButtonColor: "#2861ee",

            });

            if (!result.isConfirmed) {
                return;
            }

            await deleteDoc(
                doc(
                    db,
                    FINANCE_COLLECTION,
                    operation.id
                )
            );

            if (editingId === operation.id) {
                resetForm();
            }

            showToast(
                "success",
                "Операцію видалено"
            );
            await loadOperations(true);
        } catch (error) {
            console.error(
                "Помилка видалення:",
                error
            );

            showToast(
                "error",
                "Не вдалося видалити операцію"
            );
        } finally {
            setSaving(false);
        }
    };

    const summaryCards = [
        {
            title: "Доходи",
            value: totals.income,
            Icon: TrendingUp,
            color: "text-success",
            background: "bg-success-soft",
        },
        {
            title: "Витрати",
            value: totals.expense,
            Icon: TrendingDown,
            color: "text-danger",
            background: "bg-danger-soft",
        },
        {
            title: "Баланс",
            value: totals.balance,
            Icon: Wallet,
            color:
                totals.balance >= 0
                    ? "text-accent"
                    : "text-danger",
            background: "bg-accent-soft",
        },
    ];

    const disabled =
        saving || historyLoading || Boolean(error);

    return (
        <section className="space-y-3 sm:space-y-6">

            {/* Заголовок */}
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                            <Wallet size={25} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-black text-primary">
                                Фінанси
                            </h1>

                            <p className="mt-1 text-sm text-tertiary">
                                Облік доходів та витрат RBoard
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => loadOperations(true)}
                            disabled={loading || saving}
                            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-secondary transition hover:bg-hover disabled:opacity-50"
                        >
                            <RefreshCw
                                size={17}
                                className={loading ? "animate-spin" : ""}
                            />
                            Оновити
                        </button>

                        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-input px-3 sm:flex-none">
                            <CalendarDays
                                size={17}
                                className="shrink-0 text-tertiary"
                            />

                            <select
                                value={selectedPeriod}
                                onChange={(event) =>
                                    setSelectedPeriod(event.target.value)
                                }
                                className="w-full min-w-0 cursor-pointer bg-transparent py-2.5 text-sm font-semibold text-secondary outline-none sm:w-auto"
                            >
                                <option value="all">
                                    За весь час
                                </option>

                                {availableMonths.map((month) => (
                                    <option key={month} value={month}>
                                        {formatMonth(month)}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <button
                            type="button"
                            disabled={saving}
                            aria-expanded={showAnalytics}
                            onClick={() =>
                                setShowAnalytics((previous) => !previous)
                            }
                            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 sm:w-auto sm:px-4 sm:text-sm ${showAnalytics
                                ? "border-accent-border bg-accent-soft text-accent hover:bg-accent/15"
                                : "border-brand bg-brand text-on-brand hover:bg-brand-hover"
                                }`}
                        >
                            <ChartNoAxesCombined
                                size={17}
                                className="shrink-0"
                            />

                            {showAnalytics
                                ? "Приховати аналітику"
                                : "Показати аналітику"}

                            {showAnalytics ? (
                                <ChevronUp size={15} />
                            ) : (
                                <ChevronDown size={15} />
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {error && (
                <div className="rounded-2xl border border-danger-border bg-danger-soft p-4 text-sm font-medium text-danger">
                    {error}
                </div>
            )}

            {/* Фінансові підсумки */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4">
                {summaryCards.map(
                    ({
                        title,
                        value,
                        Icon,
                        color,
                        background,
                    }) => (
                        <div
                            key={title}
                            className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card sm:block sm:p-5"
                        >
                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:mb-4 sm:h-11 sm:w-11 ${background} ${color}`}
                            >
                                <Icon className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]" />
                            </div>

                            <p className="shrink-0 text-sm font-semibold text-tertiary">
                                {title}
                            </p>

                            <p
                                className={`ml-auto min-w-0 break-words text-right text-base font-black tabular-nums sm:ml-0 sm:mt-2 sm:text-left sm:text-2xl ${color}`}
                            >
                                {historyLoading || error
                                    ? "—"
                                    : formatMoney(value)}
                            </p>
                        </div>
                    )
                )}
            </div>
            {/* Фінансова аналітика */}
            {showAnalytics && (
                <div>
                    {historyLoading ? (
                        <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-5 shadow-card">
                            <Loader2
                                size={26}
                                className="animate-spin text-accent"
                            />

                            <p className="text-sm font-medium text-secondary">
                                Формуємо фінансову аналітику...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="rounded-2xl border border-danger-border bg-danger-soft p-4 text-sm text-danger">
                            Не вдалося завантажити дані для аналітики.
                        </div>
                    ) : (
                        <Suspense
                            fallback={
                                <div className="flex min-h-[220px] items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-5">
                                    <Loader2
                                        size={22}
                                        className="animate-spin text-accent"
                                    />

                                    <span className="text-sm text-tertiary">
                                        Завантаження графіків...
                                    </span>
                                </div>
                            }
                        >
                            <AdminFinancesAnalytics
                                operations={periodOperations}
                                selectedPeriod={selectedPeriod}
                            />
                        </Suspense>
                    )}
                </div>
            )}
            {/* Форма */}
            <form
                onSubmit={handleSubmit}
                className="space-y-3 rounded-2xl border border-border bg-surface p-3 shadow-card sm:space-y-5 sm:rounded-3xl sm:p-7"
            >
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-primary">
                        {editingId ? (
                            <Pencil
                                size={20}
                                className="text-accent"
                            />
                        ) : (
                            <Plus
                                size={21}
                                className="text-accent"
                            />
                        )}

                        {editingId
                            ? "Редагування операції"
                            : "Додати операцію"}
                    </h2>
                    <div className="order-last flex w-full items-center gap-1.5 text-[11px] text-tertiary sm:order-none sm:w-auto sm:gap-2 sm:text-xs">
                        <CalendarDays size={15} />

                        {editingId
                            ? "Дата створення не змінюється"
                            : "Дата встановлюється автоматично"}
                    </div>
                    {editingId && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={resetForm}
                            className="flex items-center gap-1 text-sm font-semibold text-tertiary hover:text-primary"
                        >
                            <X size={17} />
                            Скасувати
                        </button>
                    )}
                </div>

                {/* Тип операції */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => setType("expense")}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border p-2 text-sm font-bold transition sm:gap-2 sm:rounded-xl sm:p-3 sm:text-base ${type === "expense"
                            ? "border-danger-border bg-danger-soft text-danger"
                            : "border-border text-tertiary hover:bg-hover"
                            }`}
                    >
                        <TrendingDown className="h-4 w-4 sm:h-[19px] sm:w-[19px]" />
                        Витрата
                    </button>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => setType("income")}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border p-2 text-sm font-bold transition sm:gap-2 sm:rounded-xl sm:p-3 sm:text-base ${type === "income"
                            ? "border-success-border bg-success-soft text-success"
                            : "border-border text-tertiary hover:bg-hover"
                            }`}
                    >
                        <TrendingUp className="h-4 w-4 sm:h-[19px] sm:w-[19px]" />
                        Дохід
                    </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                    {/* Категорія */}
                    <div>
                        <label
                            htmlFor="finance-category"
                            className="mb-2 block text-sm font-semibold text-secondary"
                        >
                            Категорія
                        </label>

                        <input
                            id="finance-category"
                            type="text"
                            list="finance-categories"
                            value={category}
                            maxLength={100}
                            disabled={saving}
                            required
                            onChange={(event) =>
                                setCategory(event.target.value)
                            }
                            placeholder="Наприклад, Firebase"
                            className="w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-primary placeholder:text-placeholder outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                        />

                        <datalist id="finance-categories">
                            {categories.map((item) => (
                                <option
                                    key={item}
                                    value={item}
                                />
                            ))}
                        </datalist>
                    </div>

                    {/* Сума */}
                    <div>
                        <label
                            htmlFor="finance-amount"
                            className="mb-2 block text-sm font-semibold text-secondary"
                        >
                            Сума, грн
                        </label>

                        <input
                            id="finance-amount"
                            type="text"
                            inputMode="decimal"
                            maxLength={15}
                            required
                            disabled={saving}
                            value={amount}
                            onChange={(event) =>
                                setAmount(event.target.value)
                            }
                            placeholder="0.00"
                            className="w-full rounded-xl border border-border bg-input px-4 py-3 text-sm text-primary placeholder:text-placeholder outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={disabled}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-bold text-on-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto sm:w-auto"
                >
                    {saving ? (
                        <Loader2
                            size={19}
                            className="animate-spin"
                        />
                    ) : editingId ? (
                        <Pencil size={19} />
                    ) : (
                        <Plus size={20} />
                    )}

                    {editingId
                        ? "Зберегти зміни"
                        : "Додати операцію"}
                </button>

            </form>

            {/* Історія операцій */}
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card sm:rounded-3xl">


                <div className="flex flex-col gap-3 border-b border-border p-3 sm:gap-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">

                    <div className="shrink-0">
                        <h2 className="text-lg font-bold text-primary">
                            Історія операцій
                        </h2>

                        <p className="mt-1 text-xs text-tertiary">
                            {historyLoading
                                ? "Завантаження..."
                                : error
                                    ? "Дані недоступні"
                                    : `Показано ${filteredOperations.length} із ${totalMatchingOperations}`}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">

                        {/* Пошук */}
                        <div className="relative col-span-2 w-full sm:w-48">

                            <Search
                                size={16}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
                            />

                            <input
                                type="text"
                                value={search}
                                disabled={saving}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Назва або сума..."
                                className="w-full rounded-xl border border-border bg-input py-2.5 pl-9 pr-8 text-sm text-secondary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-2 focus:ring-accent/15"
                            />

                            {search && (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setSearch("")}
                                    title="Очистити пошук"
                                    aria-label="Очистити пошук"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-tertiary transition hover:bg-hover hover:text-secondary"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>

                        {/* Кількість операцій */}
                        <select
                            value={pageSize}
                            disabled={saving}
                            onChange={(event) =>
                                setPageSize(event.target.value)
                            }
                            className="w-full cursor-pointer rounded-xl border border-border bg-input px-3 py-2.5 text-sm font-semibold text-secondary outline-none transition focus:border-accent sm:w-auto"
                        >
                            <option value="10">
                                Показати: 10
                            </option>

                            <option value="30">
                                Показати: 30
                            </option>

                            <option value="50">
                                Показати: 50
                            </option>

                            <option value="100">
                                Показати: 100
                            </option>

                            <option value="all">
                                Показати: всі
                            </option>
                        </select>

                        {/* Фільтр операцій */}
                        <select
                            value={selectedType}
                            disabled={saving}
                            onChange={(event) =>
                                setSelectedType(event.target.value)
                            }
                            className="w-full cursor-pointer rounded-xl border border-border bg-input px-3 py-2.5 text-sm font-semibold text-secondary outline-none transition focus:border-accent sm:w-auto"
                        >
                            <option value="all">
                                Усі операції
                            </option>

                            <option value="income">
                                Доходи
                            </option>

                            <option value="expense">
                                Витрати
                            </option>
                        </select>

                    </div>
                </div>

                <div
                    ref={historyRef}
                    style={{
                        minHeight:
                            isHistoryFiltered || historyLoading
                                ? historyMinHeight
                                : undefined,
                    }}
                >
                    {historyLoading ? (
                        <div className="flex items-center justify-center gap-2 p-12 text-sm text-tertiary">
                            <Loader2
                                size={20}
                                className="animate-spin text-accent"
                            />
                            Завантаження...
                        </div>
                    ) : error || filteredOperations.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 p-12 text-center">
                            <Wallet
                                size={36}
                                className="text-tertiary"
                            />

                            <p className="text-sm font-semibold text-tertiary">
                                {error
                                    ? "Дані недоступні"
                                    : normalizedSearch
                                        ? "За вашим запитом нічого не знайдено"
                                        : "Фінансових операцій поки немає"}
                            </p>
                        </div>
                    ) : (

                        <div className="divide-y divide-border">
                            {filteredOperations.map((operation, index) => {
                                const isIncome =
                                    operation.type === "income";

                                return (
                                    <div
                                        key={operation.id}
                                        className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 p-3 transition hover:bg-hover sm:flex sm:gap-3 sm:p-5"
                                    >
                                        {/* Номер операції */}
                                        <span className="row-span-2 w-4 shrink-0 self-center text-center text-xs font-bold tabular-nums text-tertiary sm:w-7 sm:text-sm">
                                            {index + 1}.
                                        </span>

                                        {/* Іконка операції */}
                                        <div
                                            className={`row-span-2 flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${isIncome
                                                ? "bg-success-soft text-success"
                                                : "bg-danger-soft text-danger"
                                                }`}
                                        >
                                            {isIncome ? (
                                                <TrendingUp className="h-4 w-4 sm:h-[21px] sm:w-[21px]" />
                                            ) : (
                                                <TrendingDown className="h-4 w-4 sm:h-[21px] sm:w-[21px]" />
                                            )}
                                        </div>

                                        {/* Назва та дата на комп'ютері */}
                                        <div className="min-w-0 sm:flex-1">
                                            <p className="break-words text-xs font-bold text-primary sm:text-sm">
                                                {operation.category}
                                            </p>

                                            <p className="mt-1 hidden text-xs text-tertiary sm:block">
                                                {formatDate(
                                                    operation.createdAt
                                                )}
                                            </p>
                                        </div>

                                        {/* Сума */}
                                        <p
                                            className={`max-w-[120px] break-words text-right text-xs font-black tabular-nums sm:max-w-none sm:text-base ${isIncome
                                                ? "text-success"
                                                : "text-danger"
                                                }`}
                                        >
                                            {isIncome ? "+" : "−"}
                                            {formatMoney(
                                                operation.amountKop
                                            )}
                                        </p>

                                        {/* Дата на мобільних */}
                                        <p className="col-start-3 min-w-0 text-[10px] leading-tight text-tertiary sm:hidden">
                                            {formatDate(
                                                operation.createdAt
                                            )}
                                        </p>

                                        {/* Кнопки керування */}
                                        <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1">
                                            <button
                                                type="button"
                                                title="Редагувати"
                                                aria-label="Редагувати"
                                                disabled={disabled}
                                                onClick={() =>
                                                    handleEdit(operation)
                                                }
                                                className="rounded-lg p-2 text-tertiary transition hover:bg-accent-soft hover:text-accent disabled:opacity-50"
                                            >
                                                <Pencil className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" />
                                            </button>

                                            <button
                                                type="button"
                                                title="Видалити"
                                                aria-label="Видалити"
                                                disabled={disabled}
                                                onClick={() =>
                                                    handleDelete(operation)
                                                }
                                                className="rounded-lg p-2 text-tertiary transition hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                                            >
                                                <Trash2 className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                    )}
                </div>
            </div>
        </section>
    );
};

export default AdminFinances;
