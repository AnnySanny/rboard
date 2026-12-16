
import {
    lazy,
    Suspense,
    useEffect,
    useState,
} from "react";
import { NavLink } from "react-router-dom";
import {
    collection,
    getCountFromServer,
    query,
    where,
    Timestamp,
} from "firebase/firestore";
import {
    FaTelegramPlane,
    FaInstagram,
    FaFacebookF,
} from "react-icons/fa";
import {
    ArrowRight,
    CalendarDays,
    Clock3,
    FileText,
    Users,
    MessageSquare,
    ShieldCheck,
    PlusCircle,
    Newspaper,
    MapPinned,
    BarChart3,
    Loader2,
    ScrollText,
    X,
} from "lucide-react";
import AdminFirestoreUsage from "../../components/admin/analytics/AdminFirestoreUsage";
import { db } from "../../firebase";
import {
    getSocialStats,
    saveSocialStats,
    getLocalDayKey,
} from "../../utils/social/socialStats";
const GoogleAnalyticsStats = lazy(() =>
    import("../../components/admin/analytics/GoogleAnalyticsStats")
);
const getStartOfToday = () => {
    const now = new Date();

    return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0
    );
};

const formatDate = (date) =>
    new Intl.DateTimeFormat("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);

const formatWeekday = (date) =>
    new Intl.DateTimeFormat("uk-UA", {
        weekday: "short",
    })
        .format(date)
        .replace(".", "");

const formatTime = (date) =>
    new Intl.DateTimeFormat("uk-UA", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).format(date);

const Dashboard = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [showGoogleAnalytics, setShowGoogleAnalytics] =
        useState(false);
    const [statistics, setStatistics] = useState({
        listings: 0,
        newListings: 0,
        users: 0,
        newUsers: 0,
        telegramUsers: 0,
        telegramActive: 0,
        telegramInactive: 0,
        newTelegramUsers: 0,
        feedback: 0,
        pendingListings: 0,
    });

    const [statisticsLoading, setStatisticsLoading] = useState(true);
    const [statisticsError, setStatisticsError] = useState(false);

    const [socialStatistics, setSocialStatistics] = useState({
        instagram: { count: 0, todayChange: 0 },
        facebook: { count: 0, todayChange: 0 },
    });

    const [socialLoading, setSocialLoading] = useState(true);
    const [socialModal, setSocialModal] = useState(null);
    const [socialInput, setSocialInput] = useState("");
    const [socialSaving, setSocialSaving] = useState(false);
    const [socialError, setSocialError] = useState("");

    const todayKey = getLocalDayKey(currentDate);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentDate(new Date());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        let active = true;

        const loadSocial = async () => {
            try {
                setSocialLoading(true);

                const [instagram, facebook] = await Promise.all([
                    getSocialStats("instagram"),
                    getSocialStats("facebook"),
                ]);

                if (active) {
                    setSocialStatistics({ instagram, facebook });
                }
            } catch (error) {
                console.error(
                    "Помилка завантаження соціальної статистики:",
                    error
                );
            } finally {
                if (active) {
                    setSocialLoading(false);
                }
            }
        };

        loadSocial();

        return () => {
            active = false;
        };
    }, [todayKey]);

    useEffect(() => {
        let active = true;

        const loadStatistics = async () => {
            try {
                setStatisticsLoading(true);
                setStatisticsError(false);

                const startOfToday = Timestamp.fromDate(
                    getStartOfToday()
                );

                const listingsRef = collection(db, "listings");
                const usersRef = collection(db, "users");
                const telegramUsersRef = collection(
                    db,
                    "telegramSubscribers"
                );
                const feedbackRef = collection(db, "feedback");

                const [
                    listingsSnapshot,
                    newListingsSnapshot,
                    telegramUsersSnapshot,
                    telegramActiveSnapshot,
                    newTelegramUsersSnapshot,
                    usersSnapshot,
                    newUsersSnapshot,
                    feedbackSnapshot,
                    pendingSnapshot,
                ] = await Promise.all([
                    getCountFromServer(listingsRef),

                    getCountFromServer(
                        query(
                            listingsRef,
                            where("createdAt", ">=", startOfToday)
                        )
                    ),

                    getCountFromServer(telegramUsersRef),
                    getCountFromServer(
                        query(
                            telegramUsersRef,
                            where("active", "==", true)
                        )
                    ),
                    getCountFromServer(
                        query(
                            telegramUsersRef,
                            where("createdAt", ">=", startOfToday)
                        )
                    ),

                    getCountFromServer(usersRef),

                    getCountFromServer(
                        query(
                            usersRef,
                            where("createdAt", ">=", startOfToday)
                        )
                    ),

                    getCountFromServer(
                        query(
                            feedbackRef,
                            where("status", "==", "new")
                        )
                    ),

                    getCountFromServer(
                        query(
                            listingsRef,
                            where("status", "==", "pending")
                        )
                    ),
                ]);

                if (!active) return;

                setStatistics({
                    listings: listingsSnapshot.data().count,
                    newListings: newListingsSnapshot.data().count,
                    users: usersSnapshot.data().count,
                    newUsers: newUsersSnapshot.data().count,
                    telegramUsers: telegramUsersSnapshot.data().count,
                    newTelegramUsers:
                        newTelegramUsersSnapshot.data().count,
                    telegramActive: telegramActiveSnapshot.data().count,
                    telegramInactive:
                        telegramUsersSnapshot.data().count -
                        telegramActiveSnapshot.data().count,
                    feedback: feedbackSnapshot.data().count,
                    pendingListings: pendingSnapshot.data().count,
                });
            } catch (error) {
                console.error(
                    "Помилка завантаження статистики:",
                    error
                );

                if (active) {
                    setStatisticsError(true);
                }
            } finally {
                if (active) {
                    setStatisticsLoading(false);
                }
            }
        };

        loadStatistics();

        return () => {
            active = false;
        };
    }, [todayKey]);

    const openSocialModal = (platform) => {
        setSocialModal(platform);
        setSocialInput(
            String(socialStatistics[platform].count)
        );
        setSocialError("");
    };

    const closeSocialModal = () => {
        if (!socialSaving) {
            setSocialModal(null);
            setSocialError("");
        }
    };

    const handleSaveSocial = async (event) => {
        event.preventDefault();

        if (!socialModal) return;

        const raw = socialInput.trim();
        const value = Number(raw);

        if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value)) {
            setSocialError("Введи ціле невід’ємне число");
            return;
        }

        setSocialSaving(true);
        setSocialError("");

        try {
            await saveSocialStats(socialModal, value);

            const updated = await getSocialStats(socialModal);

            setSocialStatistics((previous) => ({
                ...previous,
                [socialModal]: updated,
            }));

            setSocialModal(null);
        } catch (error) {
            console.error(
                "Помилка збереження соціальної статистики:",
                error
            );

            setSocialError("Не вдалося зберегти значення");
        } finally {
            setSocialSaving(false);
        }
    };

    const navigationItems = [
        {
            title: "Оголошення",
            description:
                "Перегляд, модерація та керування оголошеннями сервісу.",
            path: "/dashboard/listings",
            icon: FileText,
        },
        {
            title: "Користувачі",
            description:
                "Перегляд користувачів, блокування та керування профілями.",
            path: "/dashboard/users",
            icon: Users,
        },
        {
            title: "Зв’язок",
            description:
                "Повідомлення, пропозиції та звернення від користувачів.",
            path: "/dashboard/contacts",
            icon: MessageSquare,
        },
        {
            title: "Створити оголошення",
            description:
                "Швидке створення нового оголошення від адміністратора.",
            path: "/dashboard/admin-create-listing",
            icon: PlusCircle,
        },
        {
            title: "Новини",
            description:
                "Створення та керування новинами сервісу.",
            path: "/dashboard/news",
            icon: Newspaper,
        },
        {
            title: "Туристичні місця",
            description:
                "Керування туристичними місцями та цікавими локаціями.",
            path: "/dashboard/tourist-places",
            icon: MapPinned,
        },
        {
            title: "Статистика",
            description:
                "Детальні показники використання та активності RBoard.",
            path: "/dashboard/statistics",
            icon: BarChart3,
        },
        {
            title: "Логи системи",
            description:
                "Показ дій адміністраторів у системі RBoard.",
            path: "/dashboard/logs",
            icon: ScrollText,
        },
    ];

    const socialItems = [
        {
            key: "instagram",
            title: "Instagram",
            Icon: FaInstagram,
            color: "text-pink-600 dark:text-pink-300",
            background: "bg-pink-50 dark:bg-pink-500/15",
        },
        {
            key: "facebook",
            title: "Facebook",
            Icon: FaFacebookF,
            color: "text-accent",
            background: "bg-accent-soft",
        },
    ];

    const changeBadge = (value) => (
        <span
            className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${value >= 0
                ? "bg-success-soft text-success"
                : "bg-danger-soft text-danger"
                }`}
        >
            {value > 0 ? "+" : ""}
            {value}
        </span>
    );

    return (
        <section className="space-y-8">
            <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
                <div className="flex flex-col gap-7 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-accent">
                            <ShieldCheck size={18} />
                            Панель керування
                        </div>

                        <h1 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-4xl">
                            Вітаємо в адміністративній панелі
                        </h1>

                        <p className="mt-4 max-w-2xl text-base leading-7 text-secondary sm:text-lg">
                            Керуйте оголошеннями, користувачами та іншими
                            розділами сервісу RBoard.
                        </p>
                    </div>

                    <div className="shrink-0 rounded-2xl border border-accent-border bg-accent-soft/70 p-5 sm:min-w-[285px]">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-accent shadow-card">
                                <CalendarDays size={21} />
                            </div>

                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-tertiary">
                                    Сьогодні
                                </p>

                                <p className="mt-0.5 text-lg font-black text-primary">
                                    {formatDate(currentDate)}

                                    <span className="ml-2 uppercase text-accent">
                                        {formatWeekday(currentDate)}
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="my-4 h-px bg-accent-border" />

                        <div className="flex items-center gap-3">
                            <Clock3
                                size={20}
                                className="text-accent"
                            />

                            <span className="font-mono text-2xl font-black tracking-tight text-primary">
                                {formatTime(currentDate)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>


            <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-black text-primary">
                            Коротка статистика
                        </h2>
                        <p className="mt-1 text-sm text-tertiary">
                            Поточний стан сервісу RBoard.
                        </p>
                    </div>

                    {(statisticsLoading || socialLoading) && (
                        <Loader2
                            size={20}
                            className="animate-spin text-accent"
                        />
                    )}
                </div>

                <div className="space-y-4">

                    <div className="grid items-stretch gap-4 lg:grid-cols-2">

                        {/* АКТИВНІСТЬ ПЛАТФОРМИ */}

                        <section className="min-w-0 rounded-2xl border border-border bg-muted/70 p-3 sm:p-4">

                            <div className="mb-3 flex items-center gap-2">

                                <FileText
                                    size={18}
                                    className="text-accent"
                                />

                                <h3 className="text-sm font-bold text-primary">

                                    Активність платформи

                                </h3>

                            </div>


                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">

                                {[
                                    {
                                        key: "listings",
                                        title: "Оголошення",
                                        count: statistics.listings,
                                        Icon: FileText,
                                        color: "text-accent",
                                        background: "bg-accent-soft",
                                        to: "/dashboard/listings",
                                        change: statistics.newListings,
                                    },
                                    {
                                        key: "pending",
                                        title: "На модерації",
                                        count: statistics.pendingListings,
                                        Icon: ShieldCheck,
                                        color: "text-warning",
                                        background: "bg-warning-soft",
                                        to: "/dashboard/listings",
                                    },
                                    {
                                        key: "feedback",
                                        title: "Нові звернення",
                                        count: statistics.feedback,
                                        Icon: MessageSquare,
                                        color: "text-violet-600 dark:text-violet-300",
                                        background: "bg-violet-50 dark:bg-violet-500/15",
                                        to: "/dashboard/contacts",
                                    },
                                ].map((item) => (

                                    <NavLink
                                        key={item.key}
                                        to={item.to}
                                        className="group flex min-w-0 flex-col justify-between rounded-xl border border-border bg-surface p-3 transition hover:border-accent-border hover:shadow-card"
                                    >
                                        <div className="flex items-center justify-between gap-1.5">

                                            <span className="min-w-0 text-xs font-semibold text-tertiary">
                                                {item.title}
                                            </span>

                                            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color}`}>
                                                <item.Icon
                                                    size={15}
                                                    strokeWidth={1.8}
                                                />
                                            </div>

                                        </div>

                                        <div className="mt-3">

                                            <p className="break-words text-[clamp(1.25rem,2vw,1.875rem)] font-black tracking-tight text-primary tabular-nums">

                                                {statisticsLoading || statisticsError
                                                    ? "—"
                                                    : new Intl.NumberFormat("uk-UA").format(item.count)}

                                            </p>

                                            <div className="mt-2 flex items-center justify-between gap-1">

                                                {item.change !== undefined &&
                                                    !statisticsLoading &&
                                                    !statisticsError ? (

                                                    <div className="flex flex-wrap items-center gap-1">
                                                        {changeBadge(item.change)}

                                                        <span className="text-[10px] text-tertiary">
                                                            сьогодні
                                                        </span>
                                                    </div>

                                                ) : (

                                                    <span className="text-[10px] text-tertiary">
                                                        Переглянути
                                                    </span>

                                                )}

                                                <ArrowRight
                                                    size={14}
                                                    className="shrink-0 text-tertiary transition group-hover:translate-x-1 group-hover:text-accent"
                                                />

                                            </div>

                                        </div>
                                    </NavLink>

                                ))}

                            </div>


                            {statisticsError && (

                                <p className="mt-3 text-xs text-danger">

                                    Не вдалося завантажити статистику.

                                </p>

                            )}

                        </section>


                        {/* ЛІМІТИ FIRESTORE */}

                        <AdminFirestoreUsage />

                    </div>


                    {!statisticsError && (

                        <div className="grid gap-4 lg:grid-cols-2">
                            <div className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5">
                                <div className="mb-4 flex items-center gap-2">
                                    <Users size={18} className="text-accent" />
                                    <h3 className="text-sm font-bold text-primary">
                                        Аудиторія RBoard
                                    </h3>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        {
                                            key: "site",
                                            title: "Користувачі сайту",
                                            count: statistics.users,
                                            change: statistics.newUsers,
                                            Icon: Users,
                                            color: "text-accent",
                                            background: "bg-accent-soft",
                                        },
                                        {
                                            key: "telegram",
                                            title: "Telegram-бот",
                                            count: statistics.telegramUsers,
                                            change: statistics.newTelegramUsers,
                                            Icon: FaTelegramPlane,
                                            color: "text-sky-500 dark:text-sky-300",
                                            background: "bg-sky-50 dark:bg-sky-500/15",
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.key}
                                            className="min-w-0 rounded-xl border border-border bg-muted/70 p-3 sm:p-4"
                                        >
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color}`}
                                                >
                                                    <item.Icon size={16} />
                                                </div>

                                                <span className="min-w-0 text-xs font-semibold text-tertiary">
                                                    {item.title}
                                                </span>
                                            </div>

                                            <p className="mt-4 break-words text-[clamp(1.25rem,2vw,1.875rem)] font-black tracking-tight text-primary tabular-nums">
                                                {statisticsLoading
                                                    ? "—"
                                                    : new Intl.NumberFormat("uk-UA").format(
                                                        item.count
                                                    )}
                                            </p>
                                            {item.key === "telegram" && !statisticsLoading && (
                                                <div className="mt-3 space-y-2">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                                                        <span className="text-success">
                                                            {statistics.telegramActive} активних
                                                        </span>

                                                        <span className="text-tertiary">
                                                            {statistics.telegramInactive} неактивних
                                                        </span>
                                                    </div>

                                                    <div className="h-1.5 overflow-hidden rounded-full bg-hover">
                                                        <div
                                                            className="h-full rounded-full bg-success transition-all duration-500"
                                                            style={{
                                                                width: `${statistics.telegramUsers > 0
                                                                    ? (
                                                                        statistics.telegramActive /
                                                                        statistics.telegramUsers
                                                                    ) * 100
                                                                    : 0
                                                                    }%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                                {changeBadge(item.change)}
                                                <span className="text-xs text-tertiary">
                                                    сьогодні
                                                </span>
                                            </div>
                                        </div>

                                    ))}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5">
                                <div className="mb-4 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <FaInstagram
                                            size={17}
                                            className="text-pink-600 dark:text-pink-300"
                                        />
                                        <h3 className="text-sm font-bold text-primary">
                                            Соціальні мережі
                                        </h3>
                                    </div>

                                    <span className="text-[11px] text-tertiary">
                                        Ручне оновлення
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {socialItems.map((item) => {
                                        const data = socialStatistics[item.key];

                                        return (
                                            <div
                                                key={item.key}
                                                className="min-w-0 rounded-xl border border-border bg-muted/70 p-3 sm:p-4"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="min-w-0 truncate text-xs font-semibold text-tertiary">
                                                        {item.title}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onDoubleClick={() =>
                                                            openSocialModal(item.key)
                                                        }
                                                        title={`Подвійний клік — редагувати ${item.title}`}
                                                        aria-label={`Редагувати ${item.title}`}
                                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color} transition hover:scale-110`}
                                                    >
                                                        <item.Icon size={16} />
                                                    </button>
                                                </div>

                                                <p className="mt-4 break-words text-[clamp(1.25rem,2vw,1.875rem)] font-black tracking-tight text-primary tabular-nums">
                                                    {socialLoading
                                                        ? "—"
                                                        : new Intl.NumberFormat(
                                                            "uk-UA"
                                                        ).format(data.count)}
                                                </p>

                                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                                    {changeBadge(data.todayChange)}
                                                    <span className="text-xs text-tertiary">
                                                        сьогодні
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div>
                <div className="mb-5">

                    {/* GOOGLE ANALYTICS */}

                    <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                                    <BarChart3 size={23} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-black text-primary">
                                        Google Analytics
                                    </h2>

                                    <p className="mt-1 text-sm text-tertiary">
                                        Відвідувачі, перегляди та активність RBoard.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowGoogleAnalytics((previous) => !previous)
                                }
                                className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover"
                            >
                                {showGoogleAnalytics
                                    ? "Приховати аналітику"
                                    : "Відкрити аналітику"}
                            </button>
                        </div>

                        {showGoogleAnalytics && (
                            <Suspense
                                fallback={
                                    <div className="flex justify-center py-8">
                                        <Loader2
                                            size={25}
                                            className="animate-spin text-accent"
                                        />
                                    </div>
                                }
                            >
                                <GoogleAnalyticsStats />
                            </Suspense>
                        )}
                    </div>

                    <h2 className="text-xl font-black text-primary">
                        Керування сервісом
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-tertiary">
                        Швидкий перехід до основних розділів
                        адміністративної панелі.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {navigationItems.map(
                        ({
                            title,
                            description,
                            path,
                            icon: Icon,
                        }) => (
                            <NavLink
                                key={path}
                                to={path}
                                className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-accent-border hover:shadow-elevated"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition group-hover:bg-brand group-hover:text-on-brand">
                                        <Icon size={21} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-3">
                                            <h3 className="font-bold text-primary">
                                                {title}
                                            </h3>

                                            <ArrowRight
                                                size={17}
                                                className="shrink-0 text-tertiary transition group-hover:translate-x-1 group-hover:text-accent"
                                            />
                                        </div>

                                        <p className="mt-1.5 text-sm leading-6 text-tertiary">
                                            {description}
                                        </p>
                                    </div>
                                </div>
                            </NavLink>
                        )
                    )}
                </div>
            </div>

            {socialModal && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay/60 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeSocialModal();
                        }
                    }}
                >
                    <form
                        onSubmit={handleSaveSocial}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="social-modal-title"
                        className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-elevated"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div
                                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${socialModal === "instagram"
                                        ? "bg-pink-50 dark:bg-pink-500/15 text-pink-600 dark:text-pink-300"
                                        : "bg-accent-soft text-accent"
                                        }`}
                                >
                                    {socialModal === "instagram" ? (
                                        <FaInstagram size={23} />
                                    ) : (
                                        <FaFacebookF size={21} />
                                    )}
                                </div>

                                <div>
                                    <h2
                                        id="social-modal-title"
                                        className="text-lg font-black text-primary"
                                    >
                                        Оновити підписників
                                    </h2>

                                    <p className="mt-1 text-sm text-tertiary">
                                        {socialModal === "instagram"
                                            ? "Instagram"
                                            : "Facebook"}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={closeSocialModal}
                                disabled={socialSaving}
                                aria-label="Закрити"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-tertiary transition hover:bg-hover hover:text-secondary disabled:opacity-50"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="mt-6 rounded-xl bg-muted p-4">
                            <p className="text-xs font-semibold text-tertiary">
                                Зараз підписників
                            </p>

                            <p className="mt-1 text-2xl font-black text-primary">
                                {socialStatistics[socialModal].count}
                            </p>
                        </div>

                        <div className="mt-5">
                            <label
                                htmlFor="social-count"
                                className="mb-2 block text-sm font-semibold text-secondary"
                            >
                                Нова кількість підписників
                            </label>

                            <input
                                id="social-count"
                                type="number"
                                min="0"
                                step="1"
                                required
                                autoFocus
                                value={socialInput}
                                onChange={(event) =>
                                    setSocialInput(event.target.value)
                                }
                                className="w-full rounded-xl border border-border bg-input px-4 py-3 text-lg text-primary font-bold outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/20"
                            />
                        </div>

                        {socialError && (
                            <p className="mt-3 text-sm font-medium text-danger">
                                {socialError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={socialSaving}
                                onClick={closeSocialModal}
                                className="rounded-xl border border-border px-4 py-3 text-sm font-semibold text-secondary transition hover:bg-hover disabled:opacity-50"
                            >
                                Скасувати
                            </button>

                            <button
                                type="submit"
                                disabled={socialSaving}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
                            >
                                {socialSaving && (
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                )}

                                {socialSaving
                                    ? "Збереження..."
                                    : "Зберегти"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
};

export default Dashboard;
