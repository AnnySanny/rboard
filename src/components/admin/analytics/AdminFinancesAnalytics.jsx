
import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Legend,
} from "recharts";

import {
    PieChart as PieChartIcon,
    ChartNoAxesCombined,
    Maximize2,
    X,
} from "lucide-react";

const CHART_COLORS = [
    "#2861ed",
    "#0ea5e9",
    "#14b8a6",
    "#8b5cf6",
    "#f59e0b",
    "#f97316",
    "#ec4899",
    "#64748b",
    "#84cc16",
    "#6366f1",
];

const INCOME_COLOR = "#10b981";
const EXPENSE_COLOR = "#ef4444";

const moneyFormatter = new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "UAH",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("uk-UA", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

const formatMoney = (amountKop = 0) =>
    moneyFormatter.format(amountKop / 100);

// Форматування суми без позначення валюти
const formatAmount = (amountKop = 0) =>
    numberFormatter.format(amountKop / 100);

// Дата відповідно до часового поясу України
const dateFormatter = new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

const getDateKey = (date) => {
    const parts = Object.fromEntries(
        dateFormatter
            .formatToParts(date)
            .map(({ type, value }) => [type, value])
    );

    return `${parts.year}-${parts.month}-${parts.day}`;
};

const formatChartDate = (key) => {
    const [year, month, day] = key.split("-");

    return day
        ? `${day}.${month}`
        : `${month}.${year}`;
};

const formatFullDate = (key) => {
    const [year, month, day] = key.split("-");

    return day
        ? `${day}.${month}.${year}`
        : `${month}.${year}`;
};

const getPercentage = (value, total) => {
    if (!total) {
        return "0%";
    }

    return `${(value / total * 100).toLocaleString(
        "uk-UA",
        {
            maximumFractionDigits: 1,
        }
    )}%`;
};

// Стилі інтерактивних підказок
const TOOLTIP_STYLE = {
    borderRadius: "14px",
    border: "1px solid rgb(var(--color-border))",
    backgroundColor: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
    fontSize: "12px",
    boxShadow: "var(--shadow-elevated)",
};

// Повідомлення про відсутність даних
const EmptyChart = ({ expanded = false }) => (
    <div
        className={`flex flex-col items-center justify-center gap-2 text-center ${
            expanded
                ? "h-[260px] sm:h-[380px]"
                : "h-[130px] sm:h-[160px]"
        }`}
    >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
            <PieChartIcon
                size={24}
                strokeWidth={1.5}
                className="text-tertiary"
            />
        </div>

        <p className="text-xs text-tertiary">
            Недостатньо даних за вибраний період
        </p>
    </div>
);

// Універсальна картка графіка
const ChartCard = ({
    title,
    description,
    children,
    action,
    onExpand,
    className = "",
}) => (
    <div
        className={`min-w-0 rounded-2xl border border-border/70 bg-surface p-3 shadow-card ${className}`}
    >
        <div className="flex items-start justify-between gap-2">

            <div className="min-w-0">
                <h3 className="text-sm font-medium text-secondary">
                    {title}
                </h3>

                <p className="mt-0.5 text-[11px] leading-relaxed text-tertiary">
                    {description}
                </p>
            </div>

            {/* Кнопка розширення */}
            {onExpand && (
                <button
                    type="button"
                    onClick={onExpand}
                    title={`Розширити: ${title}`}
                    aria-label={`Розширити: ${title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-tertiary transition hover:bg-accent-soft hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-border"
                >
                    <Maximize2
                        size={15}
                        strokeWidth={1.7}
                    />
                </button>
            )}
        </div>

        {action && (
            <div className="mt-2 flex justify-end">
                {action}
            </div>
        )}

        {children}
    </div>
);

// Модальне вікно розширеного графіка
const ChartModal = ({
    title,
    description,
    children,
    onClose,
}) => {
    const modalRef = useRef(null);

    useEffect(() => {
        const modal = modalRef.current;

        if (!modal) {
            return;
        }

        const previousOverflow =
            document.body.style.overflow;

        // Відкриття нативного модального вікна
        if (!modal.open) {
            modal.showModal();
        }

        // Блокуємо прокручування фонової сторінки
        document.body.style.overflow = "hidden";

        return () => {
            if (modal.open) {
                modal.close();
            }

            document.body.style.overflow =
                previousOverflow;
        };
    }, []);

    return (
        <dialog
            ref={modalRef}
            aria-labelledby="finance-chart-modal-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (
                    event.target === event.currentTarget
                ) {
                    onClose();
                }
            }}
            className="fixed left-1/2 top-1/2 right-auto bottom-auto m-0 -translate-x-1/2 -translate-y-1/2 max-h-[92dvh] w-[calc(100%_-_24px)] max-w-5xl overflow-y-auto managed-listing-scroll overscroll-contain rounded-2xl border border-border bg-elevated p-0 text-primary shadow-elevated outline-none backdrop:bg-overlay/60 backdrop:backdrop-blur-[3px] sm:w-[calc(100%_-_48px)] sm:rounded-3xl"
        >
            <div>

                {/* Заголовок модалки */}
                <div className="sticky top-0 z-20 flex items-start justify-between gap-3 border-b border-border bg-elevated/95 p-4 backdrop-blur-md sm:p-6">

                    <div className="flex min-w-0 items-start gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                            <ChartNoAxesCombined
                                size={21}
                                strokeWidth={1.7}
                            />
                        </div>

                        <div className="min-w-0">
                            <h2
                                id="finance-chart-modal-title"
                                className="text-base font-medium text-primary sm:text-xl"
                            >
                                {title}
                            </h2>

                            <p className="mt-1 text-xs leading-relaxed text-tertiary sm:text-sm">
                                {description}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрити графік"
                        title="Закрити"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-tertiary transition hover:bg-hover hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-border"
                    >
                        <X
                            size={20}
                            strokeWidth={1.7}
                        />
                    </button>
                </div>

                {/* Вміст модалки */}
                <div className="p-3 sm:p-6">
                    {children}
                </div>

                {/* Нижня панель */}
                <div className="flex items-center justify-end border-t border-border px-4 py-3 sm:px-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl bg-muted px-5 py-2.5 text-sm font-medium text-secondary transition hover:bg-hover"
                    >
                        Закрити
                    </button>
                </div>
            </div>
        </dialog>
    );
};

// Універсальна кругова діаграма
const FinancePieChart = ({
    data,
    expanded = false,
}) => {
    const [hoveredName, setHoveredName] =
        useState(null);

    const [selectedName, setSelectedName] =
        useState(null);

    const total = useMemo(
        () => data.reduce(
            (sum, item) => sum + item.value,
            0
        ),
        [data]
    );

    const activeItem = data.find(
        (item) =>
            item.name === (hoveredName || selectedName)
    );

    const handleSelect = (name) => {
        setSelectedName((previous) =>
            previous === name ? null : name
        );
    };

    if (!data.length || !total) {
        return <EmptyChart expanded={expanded} />;
    }

    return (
        <div
            className={
                expanded
                    ? "grid min-w-0 items-center gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8"
                    : "min-w-0"
            }
        >
            {/* Кругова діаграма */}
            <div
                className={`relative w-full min-w-0 ${
                    expanded
                        ? "h-[280px] sm:h-[400px]"
                        : "mt-1 h-[150px] sm:h-[180px]"
                }`}
            >
                <ResponsiveContainer
                    width="100%"
                    height="100%"
                    minWidth={0}
                >
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius="68%"
                            outerRadius="92%"
                            paddingAngle={
                                data.length > 1 ? 3 : 0
                            }
                            cornerRadius={6}
                            stroke="none"
                            isAnimationActive={false}

                            onMouseEnter={(_, index) =>
                                setHoveredName(
                                    data[index]?.name || null
                                )
                            }

                            onMouseLeave={() =>
                                setHoveredName(null)
                            }

                            onClick={(_, index) => {
                                if (data[index]) {
                                    handleSelect(
                                        data[index].name
                                    );
                                }
                            }}
                        >
                            {data.map((item) => (
                                <Cell
                                    key={item.name}
                                    fill={item.color}
                                    fillOpacity={
                                        !activeItem ||
                                        activeItem.name === item.name
                                            ? 1
                                            : 0.25
                                    }
                                    style={{
                                        cursor: "pointer",
                                        transition:
                                            "fill-opacity 180ms ease",
                                    }}
                                />
                            ))}
                        </Pie>

                        <Tooltip
                            formatter={(value, name) => [
                                `${formatMoney(value)} (${getPercentage(
                                    value,
                                    total
                                )})`,
                                name,
                            ]}
                            contentStyle={TOOLTIP_STYLE}
                            itemStyle={{
                                fontWeight: 400, color: "rgb(var(--color-primary))",
                            }}
                        />
                    </PieChart>
                </ResponsiveContainer>

                {/* Інформація в центрі діаграми */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                    <p
                        className={`truncate text-center font-normal text-tertiary ${
                            expanded
                                ? "max-w-[155px] text-xs sm:max-w-[210px] sm:text-sm"
                                : "max-w-[82px] text-[10px] sm:max-w-[105px]"
                        }`}
                    >
                        {activeItem
                            ? activeItem.name
                            : "Загальна сума"}
                    </p>

                    <p
                        className={`mt-1 break-words text-center font-medium leading-tight tabular-nums ${
                            expanded
                                ? "max-w-[145px] text-2xl sm:max-w-[210px] sm:text-3xl"
                                : "max-w-[85px] text-sm sm:max-w-[110px] sm:text-base"
                        }`}
                        style={{
                            color:
                                activeItem?.color ||
                                "rgb(var(--color-primary))",
                        }}
                    >
                        {formatAmount(
                            activeItem?.value ?? total
                        )}
                    </p>

                    {activeItem && (
                        <p
                            className={`mt-1 font-normal text-tertiary ${
                                expanded
                                    ? "text-sm"
                                    : "text-[10px]"
                            }`}
                        >
                            {getPercentage(
                                activeItem.value,
                                total
                            )}
                        </p>
                    )}
                </div>
            </div>

            {/* Інтерактивні підписи */}
            <div
                className={`min-w-0 overflow-y-auto managed-listing-scroll overscroll-contain ${
                    expanded
                        ? "max-h-[280px] space-y-1 sm:max-h-[420px]"
                        : "mt-1 max-h-[100px] space-y-0.5 sm:max-h-[120px]"
                }`}
            >
                {expanded && (
                    <div className="mb-3 flex items-center justify-between border-b border-border px-2 pb-2 text-xs text-tertiary">
                        <span>Категорія</span>
                        <span>Сума, грн / Частка</span>
                    </div>
                )}

                {data.map((item) => (
                    <button
                        key={item.name}
                        type="button"
                        aria-pressed={
                            selectedName === item.name
                        }

                        onMouseEnter={() =>
                            setHoveredName(item.name)
                        }

                        onMouseLeave={() =>
                            setHoveredName(null)
                        }

                        onFocus={() =>
                            setHoveredName(item.name)
                        }

                        onBlur={() =>
                            setHoveredName(null)
                        }

                        onClick={() =>
                            handleSelect(item.name)
                        }

                        className={`flex w-full min-w-0 items-center rounded-lg text-left transition ${
                            expanded
                                ? "gap-3 px-3 py-2.5"
                                : "gap-1.5 px-1.5 py-1"
                        } ${
                            activeItem?.name === item.name
                                ? "bg-hover/80"
                                : "hover:bg-hover"
                        }`}
                    >
                        <span
                            className={`shrink-0 rounded-full ${
                                expanded
                                    ? "h-3 w-3"
                                    : "h-2 w-2"
                            }`}
                            style={{
                                backgroundColor: item.color,
                            }}
                        />

                        <span
                            className={`min-w-0 flex-1 break-words font-normal text-secondary ${
                                expanded
                                    ? "text-sm"
                                    : "text-xs"
                            }`}
                        >
                            {item.name}
                        </span>

                        <span
                            className={`max-w-[42%] break-words text-right font-medium tabular-nums text-secondary ${
                                expanded
                                    ? "text-sm"
                                    : "text-xs"
                            }`}
                        >
                            {formatAmount(item.value)}
                        </span>

                        <span
                            className={`shrink-0 text-right font-normal tabular-nums text-tertiary ${
                                expanded
                                    ? "w-12 text-xs"
                                    : "w-10 text-[10px]"
                            }`}
                        >
                            {getPercentage(
                                item.value,
                                total
                            )}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
};

// Формування динаміки додавання операцій
const buildTimeline = (
    operations,
    selectedPeriod
) => {
    const monthly = selectedPeriod === "all";
    const grouped = new Map();

    operations.forEach((operation) => {
        if (!operation.createdAt?.toDate) {
            return;
        }

        const dateKey = getDateKey(
            operation.createdAt.toDate()
        );

        const key = monthly
            ? dateKey.slice(0, 7)
            : dateKey;

        if (!grouped.has(key)) {
            grouped.set(key, {
                key,
                income: 0,
                expense: 0,
                incomeAmount: 0,
                expenseAmount: 0,
            });
        }

        const item = grouped.get(key);

        if (operation.type === "income") {
            item.income += 1;
            item.incomeAmount += operation.amountKop;
        }

        if (operation.type === "expense") {
            item.expense += 1;
            item.expenseAmount += operation.amountKop;
        }
    });

    if (!grouped.size) {
        return [];
    }

    const keys = [...grouped.keys()].sort();
    const today = getDateKey(new Date());

    const firstKey = monthly
        ? keys[0]
        : `${selectedPeriod}-01`;

    const lastKey = monthly
        ? today.slice(0, 7)
        : `${selectedPeriod}-31`;

    const cursor = new Date(
        `${firstKey}${monthly ? "-01" : ""}T12:00:00Z`
    );

    const timeline = [];

    // Додаємо дні та місяці без операцій
    while (true) {
        const fullKey = cursor
            .toISOString()
            .slice(0, 10);

        const key = monthly
            ? fullKey.slice(0, 7)
            : fullKey;

        if (
            key > lastKey ||
            (!monthly && fullKey > today)
        ) {
            break;
        }

        const item = grouped.get(key) || {
            key,
            income: 0,
            expense: 0,
            incomeAmount: 0,
            expenseAmount: 0,
        };

        timeline.push({
            ...item,
            label: formatChartDate(key),
        });

        if (monthly) {
            cursor.setUTCMonth(
                cursor.getUTCMonth() + 1
            );
        } else {
            cursor.setUTCDate(
                cursor.getUTCDate() + 1
            );
        }
    }

    return timeline;
};

// Підказка для лінійного графіка
const TimelineTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) {
        return null;
    }

    const item = payload[0].payload;

    return (
        <div className="min-w-[150px] space-y-2.5 rounded-2xl border border-border bg-elevated p-3 text-xs shadow-elevated">

            <p className="border-b border-border pb-2 font-medium text-secondary">
                {formatFullDate(item.key)}
            </p>

            {/* Доходи */}
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />

                    <span className="flex-1 text-tertiary">
                        Доходи
                    </span>

                    <span className="font-medium text-success">
                        {item.income} оп.
                    </span>
                </div>

                <p className="text-right text-tertiary">
                    {formatMoney(item.incomeAmount)}
                </p>
            </div>

            {/* Витрати */}
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-500" />

                    <span className="flex-1 text-tertiary">
                        Витрати
                    </span>

                    <span className="font-medium text-danger">
                        {item.expense} оп.
                    </span>
                </div>

                <p className="text-right text-tertiary">
                    {formatMoney(item.expenseAmount)}
                </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
                <span className="text-tertiary">
                    Усього операцій
                </span>

                <span className="font-medium text-secondary">
                    {item.income + item.expense}
                </span>
            </div>
        </div>
    );
};

// Універсальний лінійний графік
const FinanceTimelineChart = ({
    data,
    expanded = false,
}) => {
    if (!data.length) {
        return <EmptyChart expanded={expanded} />;
    }

    return (
        <div
            className={`min-w-0 w-full ${
                expanded
                    ? "h-[280px] sm:h-[450px]"
                    : "mt-2 h-[170px] sm:h-[210px]"
            }`}
        >
            <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
            >
                <LineChart
                    data={data}
                    margin={{
                        top: 10,
                        right: expanded ? 16 : 8,
                        left: 0,
                        bottom: 0,
                    }}
                >
                    <CartesianGrid
                        stroke="rgb(var(--color-border))"
                        strokeDasharray="3 5"
                        vertical={false}
                    />

                    <XAxis
                        dataKey="label"
                        tick={{
                            fontSize: expanded ? 12 : 10,
                            fill: "rgb(var(--color-tertiary))",
                        }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={expanded ? 20 : 16}
                        tickMargin={8}
                    />

                    <YAxis
                        width={expanded ? 38 : 26}
                        allowDecimals={false}
                        tick={{
                            fontSize: expanded ? 12 : 10,
                            fill: "rgb(var(--color-tertiary))",
                        }}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                    />

                    <Tooltip
                        content={<TimelineTooltip />}
                        cursor={{
                            stroke: "rgb(var(--color-border-strong))",
                            strokeDasharray: "4 4",
                        }}
                    />

                    <Legend
                        iconType="circle"
                        iconSize={expanded ? 10 : 7}
                        wrapperStyle={{
                            fontSize: expanded
                                ? "13px"
                                : "11px",
                            paddingTop: expanded
                                ? "12px"
                                : "5px",
                        }}
                        formatter={(value) => (
                            <span className="font-normal text-tertiary">
                                {value}
                            </span>
                        )}
                    />

                    {/* Доходи */}
                    <Line
                        type="monotone"
                        dataKey="income"
                        name="Доходи"
                        stroke={INCOME_COLOR}
                        strokeWidth={expanded ? 2.5 : 2}
                        dot={{
                            r: expanded ? 3 : 2,
                            fill: INCOME_COLOR,
                            stroke: "rgb(var(--color-surface))",
                            strokeWidth: 1,
                        }}
                        activeDot={{
                            r: expanded ? 6 : 5,
                            stroke: "rgb(var(--color-surface))",
                            strokeWidth: 2,
                        }}
                        isAnimationActive={false}
                    />

                    {/* Витрати */}
                    <Line
                        type="monotone"
                        dataKey="expense"
                        name="Витрати"
                        stroke={EXPENSE_COLOR}
                        strokeWidth={expanded ? 2.5 : 2}
                        dot={{
                            r: expanded ? 3 : 2,
                            fill: EXPENSE_COLOR,
                            stroke: "rgb(var(--color-surface))",
                            strokeWidth: 1,
                        }}
                        activeDot={{
                            r: expanded ? 6 : 5,
                            stroke: "rgb(var(--color-surface))",
                            strokeWidth: 2,
                        }}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

// Селектор типів категорій
const CategorySelect = ({
    value,
    onChange,
}) => (
    <select
        aria-label="Тип категорій"
        value={value}
        onChange={(event) =>
            onChange(event.target.value)
        }
        className="max-w-full cursor-pointer rounded-lg border border-border/80 bg-muted px-2.5 py-1.5 text-xs font-normal text-tertiary outline-none transition hover:bg-surface focus:border-accent"
    >
        <option value="all">
            Усі категорії
        </option>

        <option value="expense">
            Категорії витрат
        </option>

        <option value="income">
            Категорії доходів
        </option>
    </select>
);

const AdminFinancesAnalytics = ({
    operations,
    selectedPeriod,
}) => {
    const [categoryType, setCategoryType] =
        useState("all");

    // Активне модальне вікно
    const [expandedChart, setExpandedChart] =
        useState(null);

    // Співвідношення доходів і витрат
    const financeData = useMemo(() => {
        let income = 0;
        let expense = 0;

        operations.forEach((operation) => {
            if (operation.type === "income") {
                income += operation.amountKop;
            }

            if (operation.type === "expense") {
                expense += operation.amountKop;
            }
        });

        return [
            {
                name: "Доходи",
                value: income,
                color: INCOME_COLOR,
            },
            {
                name: "Витрати",
                value: expense,
                color: EXPENSE_COLOR,
            },
        ].filter((item) => item.value > 0);
    }, [operations]);

    // Розподіл фінансів за категоріями
    const categoryData = useMemo(() => {
        const categories = new Map();

        operations.forEach((operation) => {
            if (
                categoryType !== "all" &&
                operation.type !== categoryType
            ) {
                return;
            }

            const name =
                operation.category?.trim() ||
                "Без категорії";

            const key =
                name.toLocaleLowerCase("uk-UA");

            if (!categories.has(key)) {
                categories.set(key, {
                    name,
                    value: 0,
                });
            }

            categories.get(key).value +=
                operation.amountKop;
        });

        return [...categories.values()]
            .filter((item) => item.value > 0)
            .sort((a, b) => b.value - a.value)
            .map((item, index) => ({
                ...item,
                color:
                    CHART_COLORS[
                        index % CHART_COLORS.length
                    ],
            }));
    }, [operations, categoryType]);

    // Графік додавання операцій
    const timelineData = useMemo(
        () => buildTimeline(
            operations,
            selectedPeriod
        ),
        [operations, selectedPeriod]
    );

    // Назви та описи графіків
    const chartInfo = {
        finance: {
            title: "Доходи та витрати",
            description:
                "Співвідношення надходжень і витрат",
        },

        categories: {
            title: "Категорії операцій",
            description:
                "Розподіл фінансових сум за категоріями",
        },

        timeline: {
            title: "Динаміка операцій",
            description:
                selectedPeriod === "all"
                    ? "Кількість операцій за місяцями"
                    : "Кількість операцій за днями",
        },
    };

    // Назва вибраного періоду
    const periodLabel = useMemo(() => {
        if (selectedPeriod === "all") {
            return "За весь час";
        }

        return new Date(
            `${selectedPeriod}-15T12:00:00Z`
        ).toLocaleDateString("uk-UA", {
            timeZone: "Europe/Kyiv",
            month: "long",
            year: "numeric",
        });
    }, [selectedPeriod]);

    return (
        <section className="space-y-3">

            {/* Заголовок аналітики */}
            <div className="flex items-center justify-between gap-2 px-1">

                <div className="flex items-center gap-2.5">

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <ChartNoAxesCombined
                            size={17}
                            strokeWidth={1.7}
                        />
                    </div>

                    <div>
                        <h2 className="text-base font-medium text-secondary">
                            Фінансова аналітика
                        </h2>

                        <p className="text-[11px] text-tertiary">
                            Проаналізовано операцій: {
                                operations.length
                            }
                        </p>
                    </div>
                </div>

                <span className="hidden rounded-lg bg-muted px-2.5 py-1 text-xs font-normal text-tertiary sm:inline-flex">
                    {periodLabel}
                </span>
            </div>

            {/* Фінансові діаграми */}
            <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2 2xl:grid-cols-3">

                {/* Доходи та витрати */}
                <ChartCard
                    title={chartInfo.finance.title}
                    description="Співвідношення сум, грн"
                    onExpand={() =>
                        setExpandedChart("finance")
                    }
                >
                    <FinancePieChart
                        data={financeData}
                    />
                </ChartCard>

                {/* Категорії операцій */}
                <ChartCard
                    title={chartInfo.categories.title}
                    description="Розподіл сум за категоріями, грн"
                    onExpand={() =>
                        setExpandedChart("categories")
                    }
                    action={
                        <CategorySelect
                            value={categoryType}
                            onChange={setCategoryType}
                        />
                    }
                >
                    <FinancePieChart
                        key={categoryType}
                        data={categoryData}
                    />
                </ChartCard>

                {/* Динаміка операцій */}
                <ChartCard
                    className="lg:col-span-2 2xl:col-span-1"
                    title={chartInfo.timeline.title}
                    description={
                        chartInfo.timeline.description
                    }
                    onExpand={() =>
                        setExpandedChart("timeline")
                    }
                >
                    <FinanceTimelineChart
                        data={timelineData}
                    />
                </ChartCard>
            </div>

            {/* Модальне вікно розширеного графіка */}
            {expandedChart && (
                <ChartModal
                    title={
                        chartInfo[expandedChart].title
                    }
                    description={
                        `${chartInfo[expandedChart].description} · ${periodLabel}`
                    }
                    onClose={() =>
                        setExpandedChart(null)
                    }
                >

                    {/* Доходи та витрати */}
                    {expandedChart === "finance" && (
                        <FinancePieChart
                            data={financeData}
                            expanded
                        />
                    )}

                    {/* Категорії операцій */}
                    {expandedChart === "categories" && (
                        <div className="space-y-4">

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs text-tertiary sm:text-sm">
                                    Категорій: {
                                        categoryData.length
                                    }
                                </p>

                                <CategorySelect
                                    value={categoryType}
                                    onChange={setCategoryType}
                                />
                            </div>

                            <FinancePieChart
                                key={categoryType}
                                data={categoryData}
                                expanded
                            />
                        </div>
                    )}

                    {/* Динаміка операцій */}
                    {expandedChart === "timeline" && (
                        <FinanceTimelineChart
                            data={timelineData}
                            expanded
                        />
                    )}

                </ChartModal>
            )}
        </section>
    );
};

export default AdminFinancesAnalytics;
