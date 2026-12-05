import {
    useEffect,
    useState,
    useRef,
} from "react";
import {
    Database,
    BookOpen,
    Pencil,
    Trash2,
    RefreshCw,
    Loader2,
} from "lucide-react";

import { auth } from "../../../firebase";


// ==========================================
// НАЛАШТУВАННЯ
// ==========================================

const REFRESH_INTERVAL = 5 * 60 * 1000;
// Вартість 100 000 операцій у доларах

const OPERATION_PRICES = {
    reads: 0.033,
    writes: 0.099,
    deletes: 0.011,
};

const formatCompact = (value) => {

    if (!Number.isFinite(value)) {
        return "—";
    }

    if (value >= 1000000) {
        return `${Number((value / 1000000).toFixed(2))}м`;
    }

    if (value >= 1000) {
        return `${Number((value / 1000).toFixed(2))}к`;
    }

    return String(value);
};
const METRIC_ITEMS = [
    {
        key: "reads",
        title: "Читання",
        Icon: BookOpen,
        color: "text-blue-600",
        background: "bg-blue-50",
        progress: "bg-blue-500",
    },
    {
        key: "writes",
        title: "Записи",
        Icon: Pencil,
        color: "text-emerald-600",
        background: "bg-emerald-50",
        progress: "bg-emerald-500",
    },
    {
        key: "deletes",
        title: "Видалення",
        Icon: Trash2,
        color: "text-amber-600",
        background: "bg-amber-50",
        progress: "bg-amber-500",
    },
];

const formatNumber = (value) => {

    if (
        value === null ||
        value === undefined
    ) {
        return "—";
    }

    return new Intl.NumberFormat(
        "uk-UA"
    ).format(value);

};

const formatTime = (value) => {

    if (!value) {
        return "—";
    }

    return new Date(value).toLocaleTimeString(
        "uk-UA",
        {
            timeZone: "Europe/Kyiv",
            hour: "2-digit",
            minute: "2-digit",
        }
    );

};


// ==========================================
// КАРТКА ОПЕРАЦІЇ
// ==========================================

const UsageItem = ({
    item,
    value,
    limit,
    period,
}) => {

    const hasData = Number.isFinite(value);

    const percent =
        hasData && limit > 0
            ? (value / limit) * 100
            : 0;

    const remaining =
        hasData && limit > 0
            ? Math.max(0, limit - value)
            : null;

    const color =
        period === "day" && percent >= 90
            ? "text-red-600"
            : period === "day" && percent >= 70
                ? "text-amber-600"
                : item.color;

    return (

        <div className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">

            <div className="flex items-center justify-between gap-1.5">

                <span className="min-w-0 text-xs font-semibold text-slate-500">
                    {item.title}
                </span>

                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.background} ${color}`}>

                    <item.Icon
                        size={15}
                        strokeWidth={1.8}
                    />

                </div>

            </div>

            <div className="mt-3">

                <div
                    title={`${formatNumber(value)} операцій`}
                    className="flex flex-wrap items-baseline gap-0.5"
                >

                    <span className={`text-[clamp(1.25rem,2vw,1.875rem)] font-black tracking-tight tabular-nums ${color}`}>

                        {formatCompact(value)}

                    </span>

                    {period === "day" && limit > 0 && (

                        <span className="text-xs tabular-nums text-slate-400">

                            /{formatCompact(limit)}

                        </span>

                    )}

                </div>

                <p className="mt-1.5 text-[10px] text-slate-400">

                    {period === "day"
                        ? `Залишок ≈ ${formatCompact(remaining)}`
                        : "За останні 60 хв"}

                </p>

            </div>

        </div>

    );

};


// ==========================================
// ОСНОВНИЙ КОМПОНЕНТ
// ==========================================

const AdminFirestoreUsage = () => {

    const [usage, setUsage] =
        useState(null);

    const [period, setPeriod] =
        useState("day");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [refreshVersion, setRefreshVersion] =
        useState(0);

    const usageRef = useRef(null);


    // ======================================
    // ЗАВАНТАЖЕННЯ
    // ======================================

    useEffect(() => {

        let active = true;

        let requestPending = false;

        const controller = new AbortController();


        const loadUsage = async () => {

            if (requestPending || !active) {
                return;
            }

            requestPending = true;

            setLoading(true);
            setError("");


            try {

                const currentUser = auth.currentUser;

                if (!currentUser) {

                    throw new Error(
                        "Потрібна авторизація."
                    );

                }


                const token =
                    await currentUser.getIdToken();

                if (!active) {
                    return;
                }


                const response = await fetch(

                    "/.netlify/functions/firestore-usage",

                    {
                        method: "GET",

                        headers: {
                            Authorization: `Bearer ${token}`,
                        },

                        signal: controller.signal,
                    }

                );


                const data = await response.json();


                if (!response.ok || !data.success) {

                    throw new Error(
                        data.error ||
                        "Не вдалося отримати статистику."
                    );

                }


                if (
                    !active ||
                    auth.currentUser?.uid !== currentUser.uid
                ) {
                    return;
                }


                usageRef.current = data;

                setUsage(data);

            } catch (error) {

                if (
                    !active ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setError(
                    error.message ||
                    "Помилка завантаження."
                );

            } finally {

                requestPending = false;

                if (active) {
                    setLoading(false);
                }

            }

        };


        loadUsage();


        // Автоматично оновлюємо раз на 5 хвилин,
        // лише коли вкладка активна.

        const interval = setInterval(() => {

            if (
                document.visibilityState === "visible"
            ) {

                loadUsage();

            }

        }, REFRESH_INTERVAL);


        return () => {

            active = false;

            controller.abort();

            clearInterval(interval);

        };

    }, [refreshVersion]);


    const handleRefresh = () => {

        if (loading) {
            return;
        }

        setRefreshVersion(
            (previous) => previous + 1
        );

    };


    const currentMetrics =
        usage?.[period] || {};

    const expiredDay = Boolean(
        usage &&
        Date.now() >= Date.parse(usage.nextReset)
    );

    // Орієнтовна доплата понад безкоштовну добову квоту

    const availableCostMetrics = METRIC_ITEMS.filter(
        (item) =>
            !expiredDay &&
            Number.isFinite(usage?.day?.[item.key]) &&
            usage?.limits?.[item.key] > 0
    );

    const estimatedCost = availableCostMetrics.length > 0
        ? availableCostMetrics.reduce((total, item) => {

            const value = usage.day[item.key];
            const limit = usage.limits[item.key];

            const extra = Math.max(0, value - limit);

            return total +
                (extra / 100000) * OPERATION_PRICES[item.key];

        }, 0)
        : null;

    const incompleteCost =
        availableCostMetrics.length !== METRIC_ITEMS.length;
    
return (

    <section className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">

        {/* Заголовок */}

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

            <div className="flex items-center gap-2">

                <Database
                    size={18}
                    className="text-blue-600"
                />

                <h3 className="text-sm font-bold text-slate-800">
                    Ліміти Firestore
                </h3>

            </div>

            <div className="flex items-center gap-1.5">

                {/* Перемикач періоду */}

                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">

                    {[
                        { value: "day", label: "Доба" },
                        { value: "hour", label: "60 хв" },
                    ].map((item) => (

                        <button
                            key={item.value}
                            type="button"
                            onClick={() => setPeriod(item.value)}
                            aria-pressed={period === item.value}
                            className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${
                                period === item.value
                                    ? "bg-blue-50 text-[#2861ed]"
                                    : "text-slate-500 hover:bg-slate-50"
                            }`}
                        >

                            {item.label}

                        </button>

                    ))}

                </div>

                {/* Оновлення */}

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={loading}
                    title={`Оновлено: ${formatTime(usage?.updatedAt)}`}
                    aria-label="Оновити показники"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                >

                    <RefreshCw
                        size={14}
                        className={loading ? "animate-spin" : ""}
                    />

                </button>

            </div>

        </div>


        {/* Показники */}

        {loading && !usage ? (

            <div className="flex min-h-[110px] items-center justify-center gap-2 text-xs text-slate-400">

                <Loader2
                    size={18}
                    className="animate-spin text-blue-600"
                />

                Завантаження...

            </div>

        ) : (

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">

                {METRIC_ITEMS.map((item) => (

                    <UsageItem
                        key={item.key}
                        item={item}
                        value={
                            period === "day" && expiredDay
                                ? null
                                : currentMetrics[item.key]
                        }
                        limit={usage?.limits?.[item.key] || 0}
                        period={period}
                    />

                ))}

            </div>

        )}


        {/* Вартість та час оновлення */}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

            <div className="flex flex-wrap items-center gap-1.5">

                <span className="text-[11px] text-slate-500">

                    Доплата за добу (Blaze):

                </span>

                <span className={`text-xs font-medium tabular-nums ${
                    estimatedCost === null
                        ? "text-slate-400"
                        : estimatedCost > 0
                            ? "text-red-600"
                            : "text-emerald-600"
                }`}>

                    {estimatedCost === null
                        ? "—"
                        : estimatedCost > 0 && estimatedCost < 0.0001
                            ? "< $0.0001"
                            : `≈ $${estimatedCost.toFixed(
                                estimatedCost > 0 ? 4 : 2
                            )}`}

                </span>

                {estimatedCost !== null && incompleteCost && (

                    <span className="text-[10px] text-amber-600">
                        Неповні дані
                    </span>

                )}

            </div>

            <span className="text-[10px] text-slate-400">

                Оновлено: {formatTime(usage?.updatedAt)}

            </span>

        </div>


        {/* Помилка */}

        {error && (

            <p className="mt-2 text-[11px] text-red-600">

                {error}

                {usage && " Показано попередні дані."}

            </p>

        )}

    </section>

);
};

export default AdminFirestoreUsage;