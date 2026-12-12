import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    collection,
    query,
    orderBy,
    limit,
    startAfter,
    getDocsFromServer,
    documentId,
    Timestamp,
} from "firebase/firestore";
import { Link } from "react-router-dom";
import {
    Trophy,
    Users,
    UserRound,
    RefreshCw,
    LoaderCircle,
    ChevronDown,
    AlertCircle,
    Medal,
    Clock3,
    ChevronRight,
    Trash2,
    ListChecks,
    CheckCircle2,
} from "lucide-react";

import { auth, db } from "../../firebase";
import Swal from "sweetalert2";

import {
    CONTEST_ID,
    useContest,
} from "../../context/ContestContext";

const PAGE_SIZE = 20;
const CACHE_DURATION = 2 * 60 * 60 * 1000;
const AUTO_REFRESH_DELAY = CACHE_DURATION;
const ADMIN_REFRESH_DELAY = 60 * 1000;
const AUTO_RETRY_DELAY = 10 * 60 * 1000;

const CACHE_KEY = `rboard_leaderboard_${CONTEST_ID}_v1`;

const restoreParticipant = (participant) => ({
    ...participant,

    lastFoundAt: participant.lastFoundAt
        ? new Timestamp(
            participant.lastFoundAt.seconds,
            participant.lastFoundAt.nanoseconds
        )
        : null,
});

const readLeaderboardCache = () => {
    try {
        const raw = localStorage.getItem(CACHE_KEY);

        if (!raw) return null;

        const cache = JSON.parse(raw);

        if (
            !Array.isArray(cache.participants) ||
            !Number.isFinite(cache.updatedAt) ||
            cache.updatedAt > Date.now()
        ) {
            return null;
        }

        return {
            ...cache,

            participants: cache.participants.map(
                restoreParticipant
            ),

            lastDocument: cache.lastDocument
                ? restoreParticipant(cache.lastDocument)
                : null,
        };

    } catch {
        return null;
    }
};

const saveLeaderboardCache = (cache) => {
    try {
        localStorage.setItem(
            CACHE_KEY,
            JSON.stringify(cache)
        );
    } catch (error) {
        console.warn(
            "Не вдалося зберегти кеш рейтингу:",
            error
        );
    }
};


const prizes = [
    {
        rank: 1,
        title: "1500 грн",
        description: "1 місце",
        cardClass: "border-amber-200 bg-amber-50",
        iconClass: "bg-amber-100 text-amber-600",
        textClass: "text-amber-700",
    },
    {
        rank: 2,
        title: "Торбина солодощів",
        description: "2 місце",
        cardClass: "border-slate-300 bg-slate-100 dark:[.contest-admin_&]:bg-muted",
        iconClass: "bg-slate-200 text-secondary",
        textClass: "text-secondary",
    },
    {
        rank: 3,
        title: "ALPA-бокс",
        description: "3 місце",
        cardClass: "border-orange-200 bg-orange-50",
        iconClass: "bg-orange-100 text-orange-600",
        textClass: "text-orange-700",
    },
    {
        rank: 4,
        title: "500 грн",
        description: "4 місце",
        cardClass: "border-blue-200 dark:[.contest-admin_&]:border-accent-border bg-blue-50",
        iconClass: "bg-blue-100 text-accent",
        textClass: "text-blue-700 dark:[.contest-admin_&]:text-accent",
    },
];

const getRankClass = (isQualified) => {
    return isQualified
        ? "bg-emerald-100 dark:[.contest-admin_&]:bg-success-soft text-emerald-700"
        : "bg-slate-100 dark:[.contest-admin_&]:bg-muted text-tertiary";
};

const getRankRowClass = (isQualified) => {
    return isQualified
        ? "bg-emerald-50/70 dark:[.contest-admin_&]:bg-success-soft/70 hover:bg-emerald-100/70 dark:[.contest-admin_&]:hover:bg-success-soft"
        : "bg-white dark:[.contest-admin_&]:bg-surface hover:bg-slate-50 dark:[.contest-admin_&]:hover:bg-hover";
};

const getProgressClass = (isQualified) => {
    return isQualified
        ? "bg-emerald-500"
        : "bg-[#2861ed]";
};

const lastFoundFormatter = new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

const formatLastFound = (value) => {
    if (!value?.toDate) return "—";

    return lastFoundFormatter.format(value.toDate());
};

const ContestLeaderboard = ({ adminView = false }) => {
    const {
        contest,
        isContestEnabled,
        isSynced,
        leaderboardRevision,
    } = useContest();
    const activeLeaderboardRevision =
        adminView ? leaderboardRevision : null;
    const canView = adminView
        ? isSynced && Boolean(contest)
        : isContestEnabled;

    const [participants, setParticipants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [lastDocument, setLastDocument] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState("");
    const [deletingUid, setDeletingUid] = useState(null);
    const [missingBoots, setMissingBoots] = useState(null);

    const missingRequestId = useRef(0);
    const [updatedAt, setUpdatedAt] = useState(0);

    const [nextRefreshAt, setNextRefreshAt] = useState(0);

    const [autoRefreshRemaining, setAutoRefreshRemaining] =
        useState(null);

    const nextAutoRefreshAt = useRef(0);

    const requestId = useRef(0);
    const cacheRef = useRef(null);

    const totalBoots = contest?.totalBoots || 0;

    const refreshBlocked = nextRefreshAt > Date.now();

    const applyCache = useCallback((cache) => {
        cacheRef.current = cache;

        setParticipants(cache.participants);
        setLastDocument(cache.lastDocument);
        setHasMore(cache.hasMore);
        setUpdatedAt(cache.updatedAt);
    }, []);

    const loadLeaderboard = useCallback(async (cursor = null) => {
        if (!canView) return;

        const currentRequest = ++requestId.current;

        if (cursor) {
            setLoadingMore(true);
        } else {
            missingRequestId.current += 1;
            setMissingBoots(null);

            setLoading(true);
            setLoadingMore(false);

            const now = Date.now();

            if (adminView) {
                setNextRefreshAt(now + ADMIN_REFRESH_DELAY);
            } else {
                nextAutoRefreshAt.current =
                    now + AUTO_REFRESH_DELAY;
            }
        }

        setError("");

        try {
            const leaderboardRef = collection(
                db,
                "contests",
                CONTEST_ID,
                "leaderboard"
            );

            const constraints = [
                orderBy("foundCount", "desc"),
                orderBy("lastFoundAt", "asc"),
                orderBy(documentId(), "asc"),
            ];

            if (cursor) {
                constraints.push(
                    startAfter(
                        cursor.foundCount,
                        cursor.lastFoundAt,
                        cursor.uid
                    )
                );
            }

            constraints.push(limit(PAGE_SIZE));

            const leaderboardQuery = query(
                leaderboardRef,
                ...constraints
            );

            const snapshot = await getDocsFromServer(
                leaderboardQuery
            );

            if (currentRequest !== requestId.current) {
                return;
            }

            const items = snapshot.docs.map((document) => {
                const data = document.data();

                return {
                    uid: document.id,
                    login: data.login || "",
                    avatarUrl: data.avatarUrl || "",
                    foundCount: data.foundCount || 0,
                    lastFoundAt: data.lastFoundAt || null,
                };
            });

            let nextParticipants = items;

            if (cursor) {
                const previous =
                    cacheRef.current?.participants || [];

                const existingIds = new Set(
                    previous.map((item) => item.uid)
                );

                nextParticipants = [
                    ...previous,

                    ...items.filter(
                        (item) => !existingIds.has(item.uid)
                    ),
                ];
            }

            const cache = {
                participants: nextParticipants,
                revision: activeLeaderboardRevision,
                lastDocument:
                    items[items.length - 1] ||
                    cursor ||
                    null,

                hasMore: snapshot.size === PAGE_SIZE,

                updatedAt: cursor
                    ? cacheRef.current?.updatedAt || Date.now()
                    : Date.now(),
            };

            applyCache(cache);

            if (!adminView) {
                saveLeaderboardCache(cache);

                if (!cursor) {
                    nextAutoRefreshAt.current =
                        cache.updatedAt + AUTO_REFRESH_DELAY;
                }
            }
        } catch (error) {
            if (currentRequest !== requestId.current) {
                return;
            }

            console.error(
                "Помилка завантаження лідерборду:",
                error
            );

            setError(
                "Не вдалося завантажити рейтинг учасників."
            );
            if (!adminView && !cursor) {
                nextAutoRefreshAt.current =
                    Date.now() + AUTO_RETRY_DELAY;
            }
        } finally {
            if (currentRequest === requestId.current) {
                setLoading(false);
                setLoadingMore(false);
            }
        }

    }, [
        canView,
        adminView,
        activeLeaderboardRevision,
        applyCache,
    ]);

    useEffect(() => {
        if (!canView) return;

        const cache = adminView
            ? null
            : readLeaderboardCache();

        const validCache = Boolean(cache);

        if (validCache) {
            applyCache(cache);
        } else {
            cacheRef.current = null;

            setParticipants([]);
            setLastDocument(null);
            setHasMore(false);
            setUpdatedAt(0);

            if (!adminView) {
                try {
                    localStorage.removeItem(CACHE_KEY);
                } catch {
                    // Кеш недоступний.
                }
            }
        }

        if (
            validCache &&
            Date.now() - cache.updatedAt < CACHE_DURATION
        ) {
            setLoading(false);
            setLoadingMore(false);
            setError("");
        } else {
            loadLeaderboard();
        }

        return () => {
            requestId.current += 1;
            missingRequestId.current += 1;
        };

    }, [
        canView,
        adminView,
        activeLeaderboardRevision,
        applyCache,
        loadLeaderboard,
    ]);

    useEffect(() => {
        if (!nextRefreshAt) return;

        const remaining = nextRefreshAt - Date.now();

        if (remaining <= 0) {
            setNextRefreshAt(0);
            return;
        }

        const timeout = setTimeout(() => {
            setNextRefreshAt(0);
        }, remaining);

        return () => clearTimeout(timeout);

    }, [nextRefreshAt]);
    useEffect(() => {
        if (!canView || adminView) return;

        const tick = () => {
            const refreshAt = Math.max(
                updatedAt
                    ? updatedAt + AUTO_REFRESH_DELAY
                    : 0,
                nextAutoRefreshAt.current
            );

            if (!refreshAt) return;

            const remaining = Math.max(
                0,
                refreshAt - Date.now()
            );

            setAutoRefreshRemaining(
                Math.ceil(remaining / 60000)
            );

            if (
                remaining === 0 &&
                !loading &&
                !loadingMore &&
                !deletingUid &&
                document.visibilityState === "visible"
            ) {
                loadLeaderboard();
            }
        };

        tick();

        const interval = setInterval(tick, 1000);

        document.addEventListener(
            "visibilitychange",
            tick
        );

        return () => {
            clearInterval(interval);

            document.removeEventListener(
                "visibilitychange",
                tick
            );
        };

    }, [
        canView,
        adminView,
        updatedAt,
        loading,
        loadingMore,
        deletingUid,
        loadLeaderboard,
    ]);
    const handleRefresh = () => {
        if (
            !adminView ||
            loading ||
            loadingMore ||
            deletingUid ||
            Date.now() < nextRefreshAt
        ) {
            return;
        }

        loadLeaderboard();
    };
    const handleMissingBoots = async (participant) => {
        if (
            !adminView ||
            deletingUid ||
            loading ||
            loadingMore
        ) return;

        const uid = participant.uid;

        const currentRequest = ++missingRequestId.current;

        if (missingBoots?.uid === uid) {
            setMissingBoots(null);
            return;
        }

        setMissingBoots({
            uid,
            loading: true,
            error: "",
            items: [],
        });

        try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error(
                    "Необхідно авторизуватися."
                );
            }

            const token = await currentUser.getIdToken();

            const response = await fetch(
                "/.netlify/functions/contest-missing-boots",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ uid }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message ||
                    "Не вдалося отримати список."
                );
            }

            if (
                currentRequest !== missingRequestId.current ||
                auth.currentUser?.uid !== currentUser.uid
            ) return;

            setMissingBoots({
                uid,
                loading: false,
                error: "",
                foundCount: data.foundCount,
                totalBoots: data.totalBoots,
                items: data.missingBoots,
            });

        } catch (error) {
            if (
                currentRequest !== missingRequestId.current
            ) return;

            setMissingBoots({
                uid,
                loading: false,
                error: error.message,
                items: [],
            });
        }
    };
    const handleDeleteParticipant = async (participant) => {
        if (
            !adminView ||
            deletingUid ||
            loading ||
            loadingMore
        ) {
            return;
        }

        setDeletingUid(participant.uid);
        missingRequestId.current += 1;
        setMissingBoots(null);

        setDeletingUid(participant.uid);
        try {
            const result = await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "warning",

                title: "Видалити учасника?",

                text: `Усі знайдені чобітки користувача ${participant.login || "Учасник RBoard"
                    } будуть обнулені. Користувач зможе повторно взяти участь у конкурсі.`,

                showCancelButton: true,

                confirmButtonText: "Видалити",
                cancelButtonText: "Скасувати",

                confirmButtonColor: "#dc2626",
                cancelButtonColor: "#2861ee",
            });

            if (!result.isConfirmed) return;

            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error(
                    "Необхідно повторно авторизуватися."
                );
            }

            const token = await currentUser.getIdToken();

            const response = await fetch(
                "/.netlify/functions/contest-reset-participant",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        uid: participant.uid,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message ||
                    "Не вдалося видалити учасника."
                );
            }

            if (!data.reset) {
                loadLeaderboard();
            }

            Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Результати учасника обнулено",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });

        } catch (error) {
            Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "error",
                title: "Не вдалося видалити учасника",
                text: error.message,
                showConfirmButton: false,
                timer: 4000,
                timerProgressBar: true,
            });
        } finally {
            setDeletingUid(null);
        }
    };
    const handleLoadMore = () => {
        if (
            loading ||
            loadingMore ||
            !hasMore ||
            deletingUid ||
            !lastDocument
        ) {
            return;
        }

        loadLeaderboard(lastDocument);
    };

    if (!canView) return null;

    return (
        <section
            className={adminView
                ? "min-w-0 contest-admin"
                : "border-y border-slate-200 dark:[.contest-admin_&]:border-border bg-white dark:[.contest-admin_&]:bg-surface"}
        >

            <div
                className={adminView
                    ? "w-full min-w-0"
                    : "mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20"}
            >

                {!adminView && (
                    <>
                        {/* Заголовок */}

                        <div className="text-center">

                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:[.contest-admin_&]:bg-accent-soft text-accent sm:h-16 sm:w-16">
                                <Trophy className="h-6 w-6 sm:h-8 sm:w-8" />
                            </div>

                            <span className="mt-4 block text-xs font-bold uppercase tracking-widest text-accent sm:mt-5 sm:text-sm">
                                Результати конкурсу
                            </span>

                            <h2 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-5xl">
                                Таблиця лідерів
                            </h2>

                            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-tertiary sm:mt-4 sm:text-lg sm:leading-7">
                                Після завершення конкурсу чотирьох переможців
                                буде обрано випадковим чином серед усіх учасників,
                                які знайдуть усі 40 святкових чобітків та виконають
                                умови конкурсу. Кожен із них матиме рівні шанси
                                на перемогу незалежно від позиції в рейтингу.
                            </p>

                        </div>
                        {/* Призи конкурсу */}

                        <div className="mx-auto mt-5 max-w-4xl sm:mt-8">

                            <h3 className="mb-3 text-center text-lg font-black tracking-tight text-primary sm:mb-4 sm:text-2xl">
                                Призи конкурсу
                            </h3>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 sm:gap-3">

                                {prizes.map((prize) => (
                                    <div
                                        key={prize.rank}
                                        className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 transition-shadow hover:shadow-sm sm:gap-4 sm:rounded-2xl sm:p-4 ${prize.cardClass}`}
                                    >

                                        <div
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${prize.iconClass}`}
                                        >
                                            <Medal
                                                className="h-6 w-6 sm:h-7 sm:w-7"
                                                strokeWidth={1.8}
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">

                                            <h4
                                                className={`text-sm font-black sm:text-base ${prize.textClass}`}
                                            >
                                                {prize.title}
                                            </h4>

                                            <p className="mt-0.5 break-words text-xs font-medium leading-5 text-secondary sm:text-sm">
                                                {prize.description}
                                            </p>

                                        </div>

                                    </div>
                                ))}

                            </div>
                        </div>
                    </>
                )}

                {/* Таблиця */}

                <div
                    className={`overflow-hidden rounded-2xl border border-slate-200 dark:[.contest-admin_&]:border-border bg-white dark:[.contest-admin_&]:bg-surface shadow-sm ${adminView
                        ? "w-full"
                        : "mx-auto mt-8 max-w-4xl sm:mt-12 sm:rounded-3xl"
                        }`}
                >

                    {/* Шапка таблиці */}

                    <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:[.contest-admin_&]:border-border bg-gradient-to-r from-slate-50 dark:[.contest-admin_&]:from-muted to-white dark:[.contest-admin_&]:to-surface px-4 py-4 sm:gap-5 sm:px-7 sm:py-5">

                        {/* Заголовок рейтингу */}

                        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:[.contest-admin_&]:bg-accent-soft text-[#2861ed] sm:h-12 sm:w-12 sm:rounded-2xl">
                                <Trophy
                                    className="h-5 w-5 sm:h-6 sm:w-6"
                                    strokeWidth={1.8}
                                />
                            </div>

                            <div className="min-w-0">
                                <h3 className="text-sm font-semibold leading-tight text-primary sm:text-lg">
                                    {adminView
                                        ? "Учасники конкурсу"
                                        : "Рейтинг учасників"}
                                </h3>

                                <p className="mt-1 text-[10px] text-tertiary sm:text-xs">
                                    {updatedAt
                                        ? `Оновлено: ${formatLastFound(
                                            Timestamp.fromMillis(updatedAt)
                                        )}`
                                        : "Знайдені чобітки"}
                                </p>
                            </div>

                        </div>

                        {/* Таймер автоматичного оновлення */}

                        {!adminView && autoRefreshRemaining !== null && (
                            <div className="flex shrink-0 flex-col items-center gap-1 rounded-xl border border-blue-100 dark:[.contest-admin_&]:border-accent-border bg-blue-50/70 px-2.5 py-2 sm:rounded-2xl sm:px-4 sm:py-2.5">

                                <span className="text-[9px] font-medium text-tertiary sm:text-[11px]">
                                    До оновлення
                                    <span className="hidden sm:inline"> рейтингу</span>
                                </span>

                                <div className="flex items-center justify-center gap-1.5 text-[#2861ed] dark:[.contest-admin_&]:text-accent">

                                    <Clock3
                                        className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                                        strokeWidth={1.8}
                                    />

                                    <span className="whitespace-nowrap text-xs font-semibold tabular-nums sm:text-sm">
                                        {loading
                                            ? "Оновлення..."
                                            : autoRefreshRemaining === 0
                                                ? "Очікування..."
                                                : `${String(
                                                    Math.floor(autoRefreshRemaining / 60)
                                                ).padStart(2, "0")} год ${String(
                                                    autoRefreshRemaining % 60
                                                ).padStart(2, "0")} хв`}
                                    </span>

                                </div>

                            </div>
                        )}

                        {/* Ручне оновлення для адміністрації */}

                        {adminView && (
                            <button
                                type="button"
                                onClick={handleRefresh}
                                disabled={loading || loadingMore || refreshBlocked}
                                title={
                                    refreshBlocked
                                        ? "Рейтинг можна оновлювати раз на хвилину"
                                        : "Оновити рейтинг"
                                }
                                aria-label="Оновити рейтинг"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 dark:[.contest-admin_&]:border-accent-border bg-blue-50 dark:[.contest-admin_&]:bg-accent-soft text-[#2861ed] transition-all duration-200 hover:border-blue-200 dark:[.contest-admin_&]:hover:border-accent hover:bg-blue-100 dark:[.contest-admin_&]:hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11"
                            >
                                <RefreshCw
                                    className={`h-4 w-4 ${loading ? "animate-spin" : ""
                                        }`}
                                />
                            </button>
                        )}

                    </div>

                    {/* Завантаження */}

                    {loading ? (

                        <div className="flex flex-col items-center justify-center gap-3 px-4 py-14">

                            <LoaderCircle className="h-8 w-8 animate-spin text-accent" />

                            <p className="text-sm text-tertiary">
                                Завантаження рейтингу...
                            </p>

                        </div>

                    ) : error && !participants.length ? (

                        <div className="px-4 py-14 text-center">

                            <AlertCircle className="mx-auto h-9 w-9 text-red-400 dark:[.contest-admin_&]:text-danger" />

                            <p className="mt-3 text-sm font-medium text-secondary">
                                {error}
                            </p>

                            {adminView ? (
                                <button
                                    type="button"
                                    onClick={handleRefresh}
                                    disabled={loading || loadingMore || refreshBlocked}
                                    className="mt-4 text-sm font-bold text-accent hover:text-blue-800 dark:[.contest-admin_&]:hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {refreshBlocked
                                        ? "Повторіть спробу за хвилину"
                                        : "Спробувати ще раз"}
                                </button>
                            ) : (
                                <p className="mt-3 text-xs text-tertiary">
                                    Рейтинг буде оновлено автоматично.
                                </p>
                            )}

                        </div>

                    ) : !participants.length ? (

                        <div className="px-5 py-12 text-center sm:py-16">

                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:[.contest-admin_&]:bg-muted text-tertiary sm:h-16 sm:w-16">
                                <Users className="h-7 w-7 sm:h-8 sm:w-8" />
                            </div>

                            <h3 className="mt-4 text-base font-bold text-primary sm:text-lg">
                                Поки немає учасників
                            </h3>

                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-tertiary">
                                Знайдіть свій перший чобіток
                                та станьте учасником рейтингу!
                            </p>

                        </div>

                    ) : (

                        <div className="divide-y divide-slate-200/70 dark:[.contest-admin_&]:divide-border">

                            {participants.map((participant, index) => {
                                const rank = index + 1;

                                const foundCount =
                                    participant.foundCount || 0;
                                const isQualified = foundCount === 40;
                                const progress = totalBoots > 0
                                    ? Math.min(
                                        100,
                                        Math.max(
                                            0,
                                            (foundCount / totalBoots) * 100
                                        )
                                    )
                                    : 0;

                                return (
                                    <div key={participant.uid}>
                                        <div
                                            className={`flex min-w-0 items-center transition-colors ${getRankRowClass(isQualified)}`}
                                        >

                                            <Link
                                                to={`/user/${participant.uid}`}
                                                title="Переглянути профіль учасника"
                                                className="group flex min-w-0 flex-1 items-center gap-2.5 px-3 py-3.5 sm:gap-5 sm:px-7 sm:py-5"
                                            >

                                                {/* Місце */}

                                                <div
                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black sm:h-12 sm:w-12 sm:rounded-xl sm:text-base ${getRankClass(isQualified)}`}
                                                >
                                                    {rank}
                                                </div>

                                                {/* Аватар */}

                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 dark:[.contest-admin_&]:border-border bg-white dark:[.contest-admin_&]:bg-surface sm:h-12 sm:w-12">

                                                    {participant.avatarUrl ? (
                                                        <img
                                                            src={participant.avatarUrl}
                                                            alt=""
                                                            loading="lazy"
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <UserRound className="h-5 w-5 text-tertiary sm:h-6 sm:w-6" />
                                                    )}

                                                </div>

                                                {/* Ім'я, дата та прогрес */}

                                                <div className="min-w-0 flex-1">

                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">

                                                        <p className="min-w-0 truncate text-sm font-bold text-primary transition group-hover:text-accent sm:text-base">
                                                            {participant.login || "Учасник RBoard"}
                                                        </p>

                                                        {isQualified && (
                                                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-100 dark:[.contest-admin_&]:bg-success-soft px-2 py-0.5 text-[9px] font-bold text-emerald-700 dark:[.contest-admin_&]:text-success sm:text-xs">
                                                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                                                Учасник розіграшу
                                                            </span>
                                                        )}

                                                    </div>

                                                    <div
                                                        title="Дата і час останньої знахідки за Києвом"
                                                        className="mt-1 flex items-center gap-1 text-[10px] font-medium text-tertiary sm:gap-1.5 sm:text-xs"
                                                    >

                                                        <Clock3 className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />

                                                        <span className="hidden sm:inline">
                                                            Остання знахідка:
                                                        </span>

                                                        <span className="tabular-nums">
                                                            {formatLastFound(participant.lastFoundAt)}
                                                        </span>

                                                    </div>

                                                    <div
                                                        className="mt-2 h-1.5 max-w-[240px] overflow-hidden rounded-full bg-slate-200/70 dark:[.contest-admin_&]:bg-hover sm:h-2"
                                                        role="progressbar"
                                                        aria-label="Прогрес пошуку"
                                                        aria-valuenow={Math.round(progress)}
                                                        aria-valuemin={0}
                                                        aria-valuemax={100}
                                                    >

                                                        <div
                                                            className={`h-full rounded-full transition-all duration-500 ${getProgressClass(isQualified)}`}
                                                            style={{
                                                                width: `${progress}%`,
                                                            }}
                                                        />

                                                    </div>

                                                </div>

                                                {/* Кількість знахідок */}

                                                <div className="shrink-0 text-right">

                                                    <div className="flex items-baseline justify-end gap-0.5">

                                                        <span
                                                            className={`text-lg font-black tabular-nums sm:text-2xl ${isQualified
                                                                ? "text-emerald-600 dark:[.contest-admin_&]:text-success"
                                                                : "text-accent"
                                                                }`}
                                                        >
                                                            {foundCount}
                                                        </span>

                                                        <span className="text-[10px] font-semibold text-tertiary sm:text-sm">
                                                            /{totalBoots}
                                                        </span>

                                                    </div>

                                                    <p className={`text-[10px] sm:text-xs ${isQualified
                                                        ? "font-semibold text-emerald-600 dark:[.contest-admin_&]:text-success"
                                                        : "text-tertiary"
                                                        }`}>
                                                        {isQualified ? "Усі знайдено" : "знайдено"}
                                                    </p>

                                                </div>

                                                {/* Перехід до профілю */}
                                                {!adminView && (
                                                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-accent sm:h-5 sm:w-5" />
                                                )}

                                            </Link>
                                            {adminView && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleMissingBoots(participant)}
                                                    disabled={
                                                        Boolean(deletingUid) ||
                                                        loading ||
                                                        loadingMore
                                                    }
                                                    title="Незнайдені чобітки"
                                                    aria-label="Незнайдені чобітки"
                                                    aria-expanded={
                                                        missingBoots?.uid === participant.uid
                                                    }
                                                    className={`mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-50 sm:h-10 sm:w-10 ${missingBoots?.uid === participant.uid
                                                        ? "border-blue-600 bg-blue-600 text-white"
                                                        : "border-blue-200 dark:[.contest-admin_&]:border-accent-border bg-blue-50 text-accent hover:bg-blue-100 dark:[.contest-admin_&]:hover:bg-accent/15"
                                                        }`}
                                                >
                                                    {missingBoots?.uid === participant.uid &&
                                                        missingBoots.loading ? (
                                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                                    ) : missingBoots?.uid === participant.uid ? (
                                                        <ChevronDown className="h-5 w-5 rotate-180" />
                                                    ) : (
                                                        <ListChecks className="h-4 w-4 sm:h-5 sm:w-5" />
                                                    )}
                                                </button>
                                            )}
                                            {adminView && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteParticipant(participant)}
                                                    disabled={Boolean(deletingUid) || loading || loadingMore}
                                                    title="Видалити учасника конкурсу"
                                                    aria-label={`Видалити учасника ${participant.login || ""}`}
                                                    className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200 dark:[.contest-admin_&]:border-danger-border bg-red-50 dark:[.contest-admin_&]:bg-danger-soft text-red-500 dark:[.contest-admin_&]:text-danger transition hover:border-red-300 dark:[.contest-admin_&]:hover:border-danger hover:bg-red-100 dark:[.contest-admin_&]:hover:bg-danger/15 hover:text-red-700 dark:[.contest-admin_&]:hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 sm:mr-5 sm:h-10 sm:w-10"
                                                >

                                                    {deletingUid === participant.uid ? (
                                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                                                    )}

                                                </button>
                                            )}
                                        </div>

                                        {adminView && missingBoots?.uid === participant.uid && (
                                            <div className="border-t border-blue-100 dark:[.contest-admin_&]:border-accent-border bg-slate-50 dark:[.contest-admin_&]:bg-muted px-3 py-4 sm:px-7 sm:py-5">

                                                {missingBoots.loading ? (
                                                    <div className="flex items-center justify-center gap-2 py-5 text-sm text-tertiary">
                                                        <LoaderCircle className="h-5 w-5 animate-spin text-accent" />
                                                        Завантаження...
                                                    </div>

                                                ) : missingBoots.error ? (
                                                    <div className="rounded-xl border border-red-200 dark:[.contest-admin_&]:border-danger-border bg-red-50 dark:[.contest-admin_&]:bg-danger-soft p-3 text-sm text-red-600 dark:[.contest-admin_&]:text-danger">
                                                        {missingBoots.error}
                                                    </div>

                                                ) : (
                                                    <>
                                                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">

                                                            <div>
                                                                <h4 className="text-sm font-black text-primary">
                                                                    Незнайдені чобітки
                                                                </h4>

                                                                <p className="mt-1 text-xs text-tertiary">
                                                                    Знайдено {missingBoots.foundCount}
                                                                    /{missingBoots.totalBoots}
                                                                </p>
                                                            </div>

                                                            <span className="rounded-lg bg-blue-100 dark:[.contest-admin_&]:bg-accent-soft px-3 py-1.5 text-xs font-bold text-blue-700 dark:[.contest-admin_&]:text-accent">
                                                                Залишилося: {missingBoots.items.length}
                                                            </span>

                                                        </div>

                                                        {missingBoots.items.length === 0 ? (
                                                            <div className="rounded-xl border border-emerald-200 dark:[.contest-admin_&]:border-success-border bg-emerald-50 dark:[.contest-admin_&]:bg-success-soft p-4 text-center text-sm font-bold text-emerald-700 dark:[.contest-admin_&]:text-success">
                                                                Усі чобітки знайдено!
                                                            </div>
                                                        ) : (
                                                            <div className="grid gap-2 sm:grid-cols-2">

                                                                {missingBoots.items.map((boot) => (
                                                                    <div
                                                                        key={boot.number}
                                                                        className="flex items-start gap-3 rounded-xl border border-slate-200 dark:[.contest-admin_&]:border-border bg-white dark:[.contest-admin_&]:bg-surface p-3"
                                                                    >

                                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:[.contest-admin_&]:bg-accent-soft text-sm font-black text-accent">
                                                                            #{boot.number}
                                                                        </div>

                                                                        <div className="min-w-0 flex-1">

                                                                            <p className="text-sm font-bold text-primary">
                                                                                {boot.page}
                                                                            </p>

                                                                            <p className="mt-1 break-words text-xs leading-5 text-tertiary">
                                                                                {boot.location}
                                                                            </p>

                                                                        </div>

                                                                    </div>
                                                                ))}

                                                            </div>
                                                        )}
                                                    </>
                                                )}

                                            </div>
                                        )}

                                    </div>
                                );
                            })}

                        </div>

                    )}

                    {/* Помилка завантаження наступної сторінки */}

                    {error && participants.length > 0 && (
                        <p className="border-t border-slate-100 dark:[.contest-admin_&]:border-border px-4 py-3 text-center text-sm text-red-500 dark:[.contest-admin_&]:text-danger">
                            {error}
                        </p>
                    )}

                    {/* Завантажити більше */}

                    {!loading && hasMore && (

                        <div className="border-t border-slate-200 dark:[.contest-admin_&]:border-border px-4 py-4 text-center sm:py-5">

                            <button
                                type="button"
                                onClick={handleLoadMore}
                                disabled={loadingMore}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-100 dark:[.contest-admin_&]:border-accent-border bg-blue-50 dark:[.contest-admin_&]:bg-accent-soft px-5 py-2.5 text-sm font-bold text-accent transition hover:bg-blue-100 dark:[.contest-admin_&]:hover:bg-accent/15 disabled:opacity-50"
                            >

                                {loadingMore ? (
                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}

                                {loadingMore
                                    ? "Завантаження..."
                                    : "Показати більше"}

                            </button>

                        </div>

                    )}

                </div>

                <p className="mt-4 text-center text-xs leading-5 text-tertiary sm:text-sm">
                    Рейтинг відображає прогрес пошуку чобітків
                    та не визначає призові місця.
                    Усі учасники, які знайдуть 40 чобітків
                    і виконають умови конкурсу, матимуть
                    рівні шанси на перемогу в розіграші.
                </p>

            </div>

        </section>
    );
};


export default ContestLeaderboard;