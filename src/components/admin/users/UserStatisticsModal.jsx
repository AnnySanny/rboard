import { useMemo, useId } from "react";

import {
    X,
    Files,
    CheckCircle2,
    Eye,
    ChartNoAxesColumn,
    ChartNoAxesCombined,
    PieChart as PieChartIcon,
    CalendarDays,
    Trophy,
    LayoutGrid,
} from "lucide-react";

import {
    Cell,
    Area,
    AreaChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";


const CHART_COLORS = [
    "#2861ed",
    "#0ea5e9",
    "#14b8a6",
    "#22c55e",
    "#f59e0b",
    "#f97316",
    "#8b5cf6",
    "#ec4899",
    "#64748b",
];

const STATUS_COLORS = {
    approved: "#10b981",
    pending: "#f59e0b",
    cancelled: "#ef4444",
    other: "#94a3b8",
};

const numberFormatter = new Intl.NumberFormat("uk-UA");

const formatNumber = (value) =>
    numberFormatter.format(value || 0);


// Перетворення дати Firestore

const getListingDate = (value) => {
    if (!value) return null;

    const date =
        value?.toDate?.() ||
        (value instanceof Date
            ? value
            : new Date(value));

    return Number.isNaN(date.getTime())
        ? null
        : date;
};


// Локальна дата без зміщення через UTC

const getLocalDateKey = (date) => {
    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
};


// =====================================
// ОСНОВНИЙ КОМПОНЕНТ
// =====================================

const UserStatisticsModal = ({
    user,
    onClose,
}) => {

    const gradientId = useId().replace(/:/g, "");

    const listings = useMemo(
        () =>
            Array.isArray(user?.listings)
                ? user.listings
                : [],
        [user]
    );


    // Основна статистика

    const statistics = useMemo(() => {

        const total = listings.length;

        let approved = 0;
        let pending = 0;
        let cancelled = 0;
        let totalViews = 0;
        let mostViewed = null;

        listings.forEach((listing) => {

            if (listing.status === "approved") {
                approved++;
            }

            if (listing.status === "pending") {
                pending++;
            }

            if (listing.status === "cancelled") {
                cancelled++;
            }

            const rawViews = Number(
                listing.views ?? 0
            );

            const views = Number.isFinite(rawViews)
                ? rawViews
                : 0;

            totalViews += views;

            if (
                !mostViewed ||
                views > mostViewed.views
            ) {
                mostViewed = {
                    ...listing,
                    views,
                };
            }

        });

        const averageViews =
            total > 0
                ? Math.round(totalViews / total)
                : 0;

        const approvalRate =
            total > 0
                ? Math.round((approved / total) * 100)
                : 0;

        return {
            total,
            approved,
            pending,
            cancelled,
            totalViews,
            averageViews,
            approvalRate,
            mostViewed,
        };

    }, [listings]);


    // Розподіл за статусами

    const statusData = useMemo(() => {

        const result = [
            {
                name: "Опубліковані",
                value: statistics.approved,
                color: STATUS_COLORS.approved,
            },
            {
                name: "На перевірці",
                value: statistics.pending,
                color: STATUS_COLORS.pending,
            },
            {
                name: "Скасовані",
                value: statistics.cancelled,
                color: STATUS_COLORS.cancelled,
            },
        ];

        const other = Math.max(
            0,
            statistics.total -
            statistics.approved -
            statistics.pending -
            statistics.cancelled
        );

        if (other > 0) {

            result.push({
                name: "Інші",
                value: other,
                color: STATUS_COLORS.other,
            });

        }

        return result;

    }, [statistics]);


    // Розподіл за категоріями

    const typeData = useMemo(() => {

        const typeCounts = new Map();

        listings.forEach((listing) => {

            const type = listing.type || "Інше";

            typeCounts.set(
                type,
                (typeCounts.get(type) || 0) + 1
            );

        });

        return Array.from(typeCounts.entries())
            .map(([name, value]) => ({
                name,
                value,
            }))
            .sort((first, second) =>
                second.value - first.value
            )
            .map((item, index) => ({
                ...item,
                color:
                    CHART_COLORS[
                        index % CHART_COLORS.length
                    ],
            }));

    }, [listings]);


    const mostPopularType =
        typeData[0] || null;


    // Публікації за останні 30 днів

    const publicationData = useMemo(() => {

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const days = [];

        for (let i = 29; i >= 0; i--) {

            const date = new Date(today);

            date.setDate(
                today.getDate() - i
            );

            days.push({

                key: getLocalDateKey(date),

                date: date.toLocaleDateString(
                    "uk-UA",
                    {
                        day: "2-digit",
                        month: "2-digit",
                    }
                ),

                fullDate: date.toLocaleDateString(
                    "uk-UA",
                    {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                    }
                ),

                count: 0,

            });

        }

        const daysMap = new Map(
            days.map((day) => [day.key, day])
        );

        listings.forEach((listing) => {

            const createdDate = getListingDate(
                listing.createdAt
            );

            if (!createdDate) return;

            const day = daysMap.get(
                getLocalDateKey(createdDate)
            );

            if (day) {
                day.count++;
            }

        });

        return days;

    }, [listings]);


    const listingsLast30Days = useMemo(
        () =>
            publicationData.reduce(
                (total, day) => total + day.count,
                0
            ),
        [publicationData]
    );


    const mostActiveDay = useMemo(() => {

        return publicationData.reduce(
            (best, day) => {

                if (day.count <= 0) {
                    return best;
                }

                return !best || day.count > best.count
                    ? day
                    : best;

            },
            null
        );

    }, [publicationData]);


    if (!user) return null;


    return (

        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay/60 p-3 backdrop-blur-sm sm:p-5"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >

            <div
                role="dialog"
                aria-modal="true"
                aria-label={`Статистика користувача ${user.login || ""}`}
                className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-elevated shadow-elevated"
                style={{
                    maxHeight: "92dvh",
                }}
            >

                {/* ЗАГОЛОВОК */}

                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">

                    <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

                            <ChartNoAxesCombined
                                size={21}
                                strokeWidth={1.8}
                            />

                        </div>

                        <div className="min-w-0">

                            <h2
                                title={user.login || "Користувач"}
                                className="truncate text-base font-semibold tracking-tight text-primary sm:text-lg"
                            >
                                {user.login || "Користувач"}
                            </h2>

                            <p className="mt-0.5 text-xs text-tertiary">
                                Статистика користувача
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрити"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-tertiary transition hover:bg-hover hover:text-secondary"
                    >
                        <X
                            size={19}
                            strokeWidth={1.8}
                        />
                    </button>

                </div>


                {/* ОСНОВНИЙ КОНТЕНТ */}

                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain managed-listing-scroll bg-muted/70 p-3 sm:space-y-4 sm:p-5">


                    {/* ГОЛОВНІ ПОКАЗНИКИ */}

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">

                        <ModalStat
                            label="Оголошень"
                            value={statistics.total}
                            description={`${statistics.pending} на перевірці`}
                            Icon={Files}
                            color="text-secondary"
                            background="bg-muted"
                        />

                        <ModalStat
                            label="Активних"
                            value={statistics.approved}
                            description={`${statistics.approvalRate}% від усіх`}
                            Icon={CheckCircle2}
                            color="text-success"
                            background="bg-success-soft"
                        />

                        <ModalStat
                            label="Переглядів"
                            value={statistics.totalViews}
                            description="Загальна кількість"
                            Icon={Eye}
                            color="text-accent"
                            background="bg-accent-soft"
                        />

                        <ModalStat
                            label="Середні перегляди"
                            value={statistics.averageViews}
                            description="На одне оголошення"
                            Icon={ChartNoAxesColumn}
                            color="text-violet-600 dark:text-violet-300"
                            background="bg-violet-50 dark:bg-violet-500/15"
                        />

                    </div>


                    {/* ГРАФІКИ */}

                    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr]">


                        {/* СТАТУСИ */}

                        <ChartCard
                            title="Статуси оголошень"
                            Icon={PieChartIcon}
                        >

                            <DonutChart
                                data={statusData}
                                centerValue={statistics.total}
                                centerLabel="Всього"
                            />

                            <ChartLegend
                                data={statusData}
                                total={statistics.total}
                            />

                        </ChartCard>


                        {/* КАТЕГОРІЇ */}

                        <ChartCard
                            title="Типи оголошень"
                            Icon={LayoutGrid}
                        >

                            <DonutChart
                                data={typeData}
                                centerValue={typeData.length}
                                centerLabel="Категорії"
                            />

                            <ChartLegend
                                data={typeData}
                                total={statistics.total}
                            />

                        </ChartCard>


                        {/* ПУБЛІКАЦІЇ */}

                        <ChartCard
                            title="Публікації за 30 днів"
                            Icon={CalendarDays}
                            className="sm:col-span-2 lg:col-span-1"
                        >

                            <div className="mt-3 h-[175px] min-w-0 w-full sm:h-[190px]">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >

                                    <AreaChart
                                        data={publicationData}
                                        margin={{
                                            top: 8,
                                            right: 6,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >

                                        <defs>

                                            <linearGradient
                                                id={gradientId}
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >

                                                <stop
                                                    offset="0%"
                                                    stopColor="rgb(var(--color-accent))"
                                                    stopOpacity={0.23}
                                                />

                                                <stop
                                                    offset="100%"
                                                    stopColor="rgb(var(--color-accent))"
                                                    stopOpacity={0.01}
                                                />

                                            </linearGradient>

                                        </defs>

                                        <CartesianGrid
                                            vertical={false}
                                            stroke="rgb(var(--color-border))"
                                            strokeDasharray="3 4"
                                        />

                                        <XAxis
                                            dataKey="date"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                                fill: "rgb(var(--color-tertiary))",
                                                fontSize: 10,
                                            }}
                                            interval="preserveStartEnd"
                                            minTickGap={24}
                                            dy={5}
                                        />

                                        <YAxis
                                            width={24}
                                            allowDecimals={false}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                                fill: "rgb(var(--color-tertiary))",
                                                fontSize: 10,
                                            }}
                                            domain={[0, "auto"]}
                                        />

                                        <Tooltip
                                            content={<LineTooltip />}
                                            cursor={{
                                                stroke: "rgb(var(--color-border-strong))",
                                                strokeDasharray: "3 3",
                                            }}
                                        />

                                        <Area
                                            type="monotone"
                                            dataKey="count"
                                            stroke="rgb(var(--color-accent))"
                                            strokeWidth={2}
                                            fill={`url(#${gradientId})`}
                                            dot={false}
                                            isAnimationActive={false}
                                            activeDot={{
                                                r: 4,
                                                fill: "rgb(var(--color-accent))",
                                                stroke: "rgb(var(--color-surface))",
                                                strokeWidth: 2,
                                            }}
                                        />

                                    </AreaChart>

                                </ResponsiveContainer>

                            </div>

                            <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-2.5">

                                <span className="text-xs text-tertiary">
                                    Створено за період
                                </span>

                                <span className="text-sm font-semibold tabular-nums text-accent">
                                    {formatNumber(listingsLast30Days)}
                                </span>

                            </div>

                        </ChartCard>

                    </div>


                    {/* КОРОТКА АНАЛІТИКА */}

                    <section className="rounded-xl border border-border bg-surface p-3 sm:p-4">

                        <div className="flex items-center gap-2">

                            <ChartNoAxesCombined
                                size={17}
                                strokeWidth={1.8}
                                className="text-accent"
                            />

                            <h3 className="text-sm font-semibold text-primary">
                                Коротка аналітика
                            </h3>

                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3">

                            <AnalyticsItem
                                label="За останні 30 днів"
                                value={`${formatNumber(listingsLast30Days)} оголошень`}
                            />

                            <AnalyticsItem
                                label="Частка опублікованих"
                                value={`${statistics.approvalRate}%`}
                            />

                            <AnalyticsItem
                                label="Середні перегляди"
                                value={`${formatNumber(statistics.averageViews)} на оголошення`}
                            />

                            <AnalyticsItem
                                label="Найчастіший тип"
                                value={
                                    mostPopularType
                                        ? `${mostPopularType.name} (${mostPopularType.value})`
                                        : "Немає даних"
                                }
                            />

                            <AnalyticsItem
                                label="Найактивніший день"
                                value={
                                    mostActiveDay
                                        ? `${mostActiveDay.fullDate} — ${mostActiveDay.count}`
                                        : "Немає активності"
                                }
                            />

                            <AnalyticsItem
                                label="Відхилених"
                                value={`${statistics.cancelled} з ${statistics.total}`}
                            />

                        </div>


                        {/* НАЙПОПУЛЯРНІШЕ ОГОЛОШЕННЯ */}

                        <div className="mt-4 flex items-center gap-3 border-t border-border pt-3">

                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning">

                                <Trophy
                                    size={17}
                                    strokeWidth={1.8}
                                />

                            </div>

                            <div className="min-w-0 flex-1">

                                <p className="text-xs text-tertiary">
                                    Найбільш переглядуване оголошення
                                </p>

                                {statistics.mostViewed &&
                                    statistics.totalViews > 0 ? (

                                    <>

                                        <p
                                            title={statistics.mostViewed.title}
                                            className="mt-0.5 truncate text-sm font-medium text-primary"
                                        >
                                            {statistics.mostViewed.title ||
                                                "Без назви"}
                                        </p>

                                        <p className="mt-0.5 text-[11px] text-tertiary">
                                            {statistics.mostViewed.type ||
                                                "Інше"}
                                        </p>

                                    </>

                                ) : (

                                    <p className="mt-1 text-xs text-tertiary">
                                        Переглядів поки немає.
                                    </p>

                                )}

                            </div>

                            {statistics.mostViewed &&
                                statistics.totalViews > 0 && (

                                <div
                                    title="Кількість переглядів"
                                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 py-2 text-sm font-medium text-accent"
                                >

                                    <Eye
                                        size={15}
                                        strokeWidth={1.8}
                                    />

                                    {formatNumber(
                                        statistics.mostViewed.views
                                    )}

                                </div>

                            )}

                        </div>

                    </section>

                </div>

            </div>

        </div>

    );

};


// =====================================
// КАРТКА ОСНОВНОГО ПОКАЗНИКА
// =====================================

const ModalStat = ({
    label,
    value,
    description,
    Icon,
    color = "text-primary",
    background = "bg-muted",
}) => (

    <div className="min-w-0 rounded-xl border border-border bg-surface p-3 sm:p-3.5">

        <div className="flex items-center gap-2">

            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${background} ${color}`}>

                <Icon
                    size={15}
                    strokeWidth={1.8}
                />

            </div>

            <p className="min-w-0 text-xs font-medium leading-4 text-tertiary">
                {label}
            </p>

        </div>

        <p className={`mt-2 break-words text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${color}`}>
            {formatNumber(value)}
        </p>

        {description && (

            <p className="mt-1 text-[11px] leading-4 text-tertiary">
                {description}
            </p>

        )}

    </div>

);


// =====================================
// КОНТЕЙНЕР ГРАФІКА
// =====================================

const ChartCard = ({
    title,
    Icon,
    children,
    className = "",
}) => (

    <section className={`flex min-w-0 flex-col rounded-xl border border-border bg-surface p-3 sm:p-3.5 ${className}`}>

        <div className="flex items-center gap-2">

            <Icon
                size={16}
                strokeWidth={1.8}
                className="shrink-0 text-accent"
            />

            <h3 className="text-sm font-medium text-primary">
                {title}
            </h3>

        </div>

        {children}

    </section>

);


// =====================================
// УНІВЕРСАЛЬНА КРУГОВА ДІАГРАМА
// =====================================

const DonutChart = ({
    data,
    centerValue,
    centerLabel,
}) => {

    const visibleData = data.filter(
        (item) => item.value > 0
    );

    const hasData = visibleData.length > 0;

    const chartData = hasData
        ? visibleData
        : [
            {
                name: "Немає даних",
                value: 1,
                color: "rgb(var(--color-border))",
            },
        ];

    return (

        <div className="relative h-[145px] min-w-0 w-full sm:h-[155px]">

            <ResponsiveContainer
                width="100%"
                height="100%"
            >

                <PieChart>

                    <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius="62%"
                        outerRadius="82%"
                        paddingAngle={
                            chartData.length > 1
                                ? 3
                                : 0
                        }
                        cornerRadius={4}
                        stroke="none"
                        isAnimationActive={false}
                    >

                        {chartData.map((item) => (

                            <Cell
                                key={item.name}
                                fill={item.color}
                            />

                        ))}

                    </Pie>

                    {hasData && (
                        <Tooltip
                            content={<PieTooltip />}
                        />
                    )}

                </PieChart>

            </ResponsiveContainer>


            {/* Число по центру */}

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                <span className="text-2xl font-semibold tabular-nums tracking-tight text-primary">
                    {formatNumber(centerValue)}
                </span>

                <span className="text-[11px] text-tertiary">
                    {centerLabel}
                </span>

            </div>

        </div>

    );

};


// =====================================
// ЛЕГЕНДА ДІАГРАМИ
// =====================================

const ChartLegend = ({
    data,
    total,
}) => {

    if (!data.length) {

        return (

            <div className="py-2 text-center text-xs text-tertiary">

                Немає даних

            </div>

        );

    }

    return (

        <div className="max-h-[112px] space-y-1 overflow-y-auto overscroll-contain managed-listing-scroll">

            {data.map((item) => {

                const percent =
                    total > 0
                        ? Math.round(
                            (item.value / total) * 100
                        )
                        : 0;

                return (

                    <div
                        key={item.name}
                        className="flex min-w-0 items-center gap-2 rounded-md px-1 py-1"
                    >

                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                                backgroundColor: item.color,
                            }}
                        />

                        <span
                            title={item.name}
                            className="min-w-0 flex-1 truncate text-xs text-tertiary"
                        >
                            {item.name}
                        </span>

                        <span className="shrink-0 text-xs font-medium tabular-nums text-secondary">
                            {formatNumber(item.value)}
                        </span>

                        <span className="w-8 shrink-0 text-right text-[10px] tabular-nums text-tertiary">
                            {percent}%
                        </span>

                    </div>

                );

            })}

        </div>

    );

};


// =====================================
// КОРОТКА АНАЛІТИКА
// =====================================

const AnalyticsItem = ({
    label,
    value,
}) => (

    <div className="min-w-0 rounded-lg bg-muted/80 px-3 py-2.5">

        <p className="text-[11px] leading-4 text-tertiary">

            {label}

        </p>

        <p
            title={String(value)}
            className="mt-1 break-words text-xs font-medium leading-5 text-primary sm:text-sm"
        >

            {value}

        </p>

    </div>

);


// =====================================
// TOOLTIP КРУГОВОЇ ДІАГРАМИ
// =====================================

const PieTooltip = ({
    active,
    payload,
}) => {

    if (!active || !payload?.length) {
        return null;
    }

    const item = payload[0];

    return (

        <div className="rounded-lg border border-border bg-elevated px-3 py-2 shadow-elevated">

            <p className="text-xs text-tertiary">

                {item.name}

            </p>

            <p className="mt-1 text-sm font-semibold tabular-nums text-primary">

                {formatNumber(item.value)} огол.

            </p>

        </div>

    );

};


// =====================================
// TOOLTIP ГРАФІКА ПУБЛІКАЦІЙ
// =====================================

const LineTooltip = ({
    active,
    payload,
}) => {

    if (!active || !payload?.length) {
        return null;
    }

    const data = payload[0]?.payload;

    return (

        <div className="rounded-lg border border-border bg-elevated px-3 py-2 shadow-elevated">

            <p className="text-xs text-tertiary">

                {data?.fullDate}

            </p>

            <p className="mt-1 text-sm font-semibold tabular-nums text-accent">

                {data?.count ?? 0} огол.

            </p>

        </div>

    );

};


export default UserStatisticsModal;