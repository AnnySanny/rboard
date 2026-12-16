
import {
    memo,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Activity,
    AlertCircle,
    Eye,
    Loader2,
    RefreshCw,
    Users,
} from "lucide-react";

import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { auth } from "../../../firebase";

const CACHE_DURATION = 10 * 60 * 1000;

const analyticsCache = new Map();
const pendingRequest = new Map();

const getCachedData = (days) => {
    const uid = auth.currentUser?.uid;

    if (!uid) return null;

    const cached = analyticsCache.get(`${uid}:${days}`);

    if (
        cached &&
        Date.now() - cached.savedAt < CACHE_DURATION
    ) {
        return cached;
    }

    return null;
};

const requestAnalytics = async (days, force = false) => {
    const user = auth.currentUser;

    if (!user) {
        throw new Error("Потрібна авторизація адміністратора.");
    }

    const key = `${user.uid}:${days}`;

    if (!force) {
        const cached = getCachedData(days);

        if (cached) {
            return cached.data;
        }
    }

    if (pendingRequest.has(key)) {
        return pendingRequest.get(key);
    }

    const promise = (async () => {
        const token = await user.getIdToken();

        const response = await fetch(
            `/.netlify/functions/google-analytics?days=${days}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                cache: "no-store",
            }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
                result?.error ||
                `Помилка сервера: ${response.status}`
            );
        }

        if (!result?.success) {
            throw new Error("Некоректна відповідь сервера.");
        }

        analyticsCache.set(key, {
            data: result,
            savedAt: Date.now(),
        });

        return result;
    })();

    pendingRequest.set(key, promise);

    try {
        return await promise;
    } finally {
        if (pendingRequest.get(key) === promise) {
            pendingRequest.delete(key);
        }
    }
};

const formatNumber = (value) =>
    Number(value || 0).toLocaleString("uk-UA");

const formatDay = (value) => {
    if (!value || value.length !== 8) return value;

    return `${value.slice(6, 8)}.${value.slice(4, 6)}`;
};

const formatDuration = (value) => {
    const seconds = Math.max(0, Math.round(Number(value) || 0));

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = seconds % 60;

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
    }

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
};

const GoogleAnalyticsStats = () => {
    const [days, setDays] = useState(7);

    const [data, setData] = useState(
        () => getCachedData(7)?.data || null
    );

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [updatedAt, setUpdatedAt] = useState(
        () => getCachedData(7)?.savedAt || null
    );

    const requestIdRef = useRef(0);

    const loadData = useCallback(async (force = false) => {
        const requestId = ++requestIdRef.current;
        const uid = auth.currentUser?.uid;

        setLoading(true);
        setError("");

        if (!force) {
            const cached = getCachedData(days);

            if (cached) {
                setData(cached.data);
                setUpdatedAt(cached.savedAt);
                setLoading(false);
                return;
            }

            setData(null);
            setUpdatedAt(null);
        }

        try {
            const result = await requestAnalytics(days, force);

            if (
                requestId !== requestIdRef.current ||
                uid !== auth.currentUser?.uid
            ) {
                return;
            }

            setData(result);

            const cached = getCachedData(days);
            setUpdatedAt(cached?.savedAt || Date.now());
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            console.error("Помилка Google Analytics:", err);

            setError(
                err.message || "Не вдалося завантажити аналітику."
            );
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [days]);

    useEffect(() => {
        loadData();

        return () => {
            requestIdRef.current += 1;
        };
    }, [loadData]);

    const visibleData = data?.period === days ? data : null;

    const cards = visibleData
        ? [
            {
                title: "Активні користувачі",
                value: visibleData.activeUsers,
                Icon: Users,
                background: "bg-accent-soft",
                color: "text-accent",
            },
            {
                title: "Сеанси",
                value: visibleData.sessions,
                Icon: Activity,
                background: "bg-success-soft",
                color: "text-success",
            },
            {
                title: "Перегляди сторінок",
                value: visibleData.views,
                Icon: Eye,
                background: "bg-violet-50 dark:bg-violet-500/15",
                color: "text-violet-600 dark:text-violet-300",
            },
        ]
        : [];

    return (
        <div className="mt-5 space-y-5">
            {/* ЗАГОЛОВОК ТА ПЕРІОД */}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h3 className="font-bold text-primary">
                        Аналітика відвідуваності
                    </h3>

                    <p className="mt-1 text-xs text-tertiary">
                        Google Analytics 4 · Останні {days} днів
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl bg-muted p-1">
                        {[7, 30, 90].map((value) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => setDays(value)}
                                aria-pressed={days === value}
                                className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                                    days === value
                                        ? "bg-surface text-accent shadow-card"
                                        : "text-tertiary hover:text-primary"
                                }`}
                            >
                                {value} дн.
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => loadData(true)}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-secondary transition hover:bg-accent-soft hover:text-accent disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "animate-spin" : ""}
                        />
                        Оновити
                    </button>
                </div>
            </div>

            {/* ПОМИЛКА */}

            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* ЗАВАНТАЖЕННЯ */}

            {loading && !visibleData ? (
                <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-tertiary">
                    <Loader2
                        size={23}
                        className="animate-spin text-accent"
                    />
                    Завантаження статистики за {days} днів...
                </div>
            ) : visibleData ? (
                <>
                    {/* ОСНОВНІ КАРТКИ */}

                    <div className="grid gap-3 sm:grid-cols-3">
                        {cards.map((item) => (
                            <div
                                key={item.title}
                                className="rounded-2xl border border-border bg-surface p-4"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs font-semibold text-tertiary">
                                        {item.title}
                                    </span>

                                    <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.background} ${item.color}`}
                                    >
                                        <item.Icon size={18} />
                                    </div>
                                </div>

                                <p className="mt-3 text-3xl font-black tracking-tight text-primary tabular-nums">
                                    {formatNumber(item.value)}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* ГРАФІК ЗА ДНЯМИ */}

                    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
                        <h3 className="text-base font-black text-primary">
                            Динаміка відвідуваності
                        </h3>

                        <p className="mt-1 text-xs text-tertiary">
                            Активність користувачів за кожен день
                        </p>

                        {visibleData.daily?.length > 0 ? (
                            <div className="mt-5 h-[310px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart
                                        data={visibleData.daily}
                                        margin={{
                                            top: 10,
                                            right: 15,
                                            left: -20,
                                            bottom: 5,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="4 4"
                                            vertical={false}
                                            stroke="rgb(var(--color-border))"
                                        />

                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={formatDay}
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={11}
                                            stroke="rgb(var(--color-tertiary))"
                                            minTickGap={20}
                                        />

                                        <YAxis
                                            allowDecimals={false}
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={11}
                                            stroke="rgb(var(--color-tertiary))"
                                        />

                                        <Tooltip
                                            labelFormatter={formatDay} contentStyle={{ backgroundColor: "rgb(var(--color-elevated))", borderColor: "rgb(var(--color-border))", borderRadius: 12, color: "rgb(var(--color-primary))" }} labelStyle={{ color: "rgb(var(--color-primary))" }} itemStyle={{ color: "rgb(var(--color-primary))" }} cursor={{ stroke: "rgb(var(--color-border-strong))" }}
                                            formatter={(value, name) => [
                                                formatNumber(value),
                                                name,
                                            ]}
                                        />

                                        <Legend />

                                        <Line
                                            type="monotone"
                                            dataKey="activeUsers"
                                            name="Користувачі"
                                            stroke="rgb(var(--color-accent))"
                                            strokeWidth={2.5}
                                            dot={false}
                                            activeDot={{ r: 5 }}
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="sessions"
                                            name="Сеанси"
                                            stroke="rgb(var(--color-success))"
                                            strokeWidth={2}
                                            dot={false}
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="views"
                                            name="Перегляди"
                                            stroke="#a855f7"
                                            strokeWidth={2}
                                            dot={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <p className="py-12 text-center text-sm text-tertiary">
                                Немає даних за вибраний період.
                            </p>
                        )}
                    </div>

                    {/* ДЖЕРЕЛА ТА СТОРІНКИ */}

                    <div className="grid gap-4 xl:grid-cols-2">
                        {/* ДЖЕРЕЛА ТРАФІКУ */}

                        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
                            <h3 className="text-base font-black text-primary">
                                Джерела трафіку
                            </h3>

                            <p className="mt-1 text-xs text-tertiary">
                                Звідки приходять відвідувачі
                            </p>

                            <div className="mt-5 overflow-x-auto managed-listing-scroll">
                                <table className="w-full min-w-[380px] text-left">
                                    <thead>
                                        <tr className="border-b border-border text-xs text-tertiary">
                                            <th className="pb-3 font-semibold">
                                                Джерело
                                            </th>
                                            <th className="pb-3 text-right font-semibold">
                                                Сеанси
                                            </th>
                                            <th className="pb-3 text-right font-semibold">
                                                Сер. час
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {(visibleData.sources || []).map(
                                            (item) => (
                                                <tr
                                                    key={item.name}
                                                    className="border-b border-border last:border-0"
                                                >
                                                    <td className="py-3 pr-3 text-sm font-semibold text-secondary">
                                                        {item.name}
                                                    </td>

                                                    <td className="py-3 text-right text-sm font-bold text-primary tabular-nums">
                                                        {formatNumber(item.sessions)}
                                                    </td>

                                                    <td className="py-3 text-right text-sm text-tertiary tabular-nums">
                                                        {formatDuration(item.averageDuration)}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <p className="mt-3 text-xs leading-5 text-tertiary">
                                Джерела визначаються за даними GA4.
                                Частина переходів із застосунків може
                                відображатися як пряма або невизначена.
                            </p>
                        </div>

                        {/* ПОПУЛЯРНІ СТОРІНКИ */}

                        <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
                            <h3 className="text-base font-black text-primary">
                                Популярні сторінки
                            </h3>

                            <p className="mt-1 text-xs text-tertiary">
                                10 сторінок із найбільшою кількістю переглядів
                            </p>

                            <div className="mt-5 overflow-x-auto managed-listing-scroll">
                                <table className="w-full min-w-[440px] text-left">
                                    <thead>
                                        <tr className="border-b border-border text-xs text-tertiary">
                                            <th className="pb-3 font-semibold">
                                                Сторінка
                                            </th>
                                            <th className="pb-3 text-right font-semibold">
                                                Перегляди
                                            </th>
                                            <th className="pb-3 text-right font-semibold">
                                                Люди
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {(visibleData.pages || []).map(
                                            (page, index) => (
                                                <tr
                                                    key={`${page.path}-${index}`}
                                                    className="border-b border-border last:border-0"
                                                >
                                                    <td className="max-w-[220px] py-3 pr-3">
                                                        <p
                                                            className="truncate text-sm font-semibold text-secondary"
                                                            title={page.title}
                                                        >
                                                            {page.title}
                                                        </p>

                                                        <p
                                                            className="mt-1 truncate text-xs text-tertiary"
                                                            title={page.path}
                                                        >
                                                            {page.path}
                                                        </p>
                                                    </td>

                                                    <td className="py-3 text-right text-sm font-bold text-primary tabular-nums">
                                                        {formatNumber(page.views)}
                                                    </td>

                                                    <td className="py-3 text-right text-sm text-tertiary tabular-nums">
                                                        {formatNumber(page.users)}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {!visibleData.pages?.length && (
                                <p className="py-8 text-center text-sm text-tertiary">
                                    Дані про сторінки відсутні.
                                </p>
                            )}
                        </div>
                    </div>
                </>
            ) : null}

            {/* ІНФОРМАЦІЯ ПРО КЕШ */}

            {visibleData && updatedAt && (
                <p className="text-xs text-tertiary">
                    Оновлено:{" "}
                    {new Date(updatedAt).toLocaleTimeString("uk-UA", {
                        hour: "2-digit",
                        minute: "2-digit",
                    })}
                    {" · "}Кеш 10 хвилин
                    {" · "}Період: {days} днів
                </p>
            )}
        </div>
    );
};

export default memo(GoogleAnalyticsStats);
