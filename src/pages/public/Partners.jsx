import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { Link } from "react-router-dom";
import { useContest } from "../../context/ContestContext";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Rocket,
    Palette,
    Store,
    Megaphone,
    UserRound,
    Handshake,
} from "lucide-react";
import {
    collection,
    getDocs,
    query,
    where,
} from "firebase/firestore";

import { db } from "../../firebase";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";

import backgroundImage from "../../image/background.webp";
import backgroundAutumn from "../../image/background-autumn.webp";
import backgroundWinter from "../../image/background-winter.webp";

const getSeasonBackground = () => {
    const month = new Date().getMonth();

    if (month >= 8 && month <= 10) {
        return backgroundAutumn;
    }

    if (month === 11 || month <= 1) {
        return backgroundWinter;
    }

    return backgroundImage;
};

const benefits = [
    {
        icon: Rocket,
        title: "Пріоритетний показ",
        description:
            "Ваші оголошення отримують пріоритет під час показу на RBoard та привертають більше уваги користувачів.",
        color: "border-blue-100 dark:border-accent-border bg-accent-soft",
        iconColor: "bg-brand text-on-brand",
    },
    {
        icon: Palette,
        title: "Унікальний дизайн",
        description:
            "Особливе оформлення карток та сторінок деталей оголошень, яке виділяє ваші пропозиції серед інших.",
        color: "border-violet-100 bg-violet-50 dark:border-violet-800/60 dark:bg-violet-950/60",
        iconColor: "bg-violet-100 text-violet-600 dark:bg-violet-500/[0.15] dark:text-violet-300",
    },
    {
        icon: Store,
        title: "Власна сторінка",
        description:
            "Окремий розділ ваших оголошень у профілі зі зручним переглядом, пошуком та фільтрацією.",
        color: "border-emerald-100 bg-emerald-50 dark:border-success-border dark:bg-success-soft",
        iconColor: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/[0.15] dark:text-success",
    },
    {
        icon: Megaphone,
        title: "Просування бізнесу",
        description:
            "Можливість поширення інформації про ваш бізнес, товари та послуги в соціальних мережах RBoard.",
        color: "border-orange-100 bg-orange-50 dark:border-warning-border dark:bg-warning-soft",
        iconColor: "bg-orange-100 text-orange-600 dark:bg-orange-500/[0.15] dark:text-warning",
    },
];
const SnowSearch = ({ onCollect, disabled }) => {
    const [target] = useState(() => ({
        x: 0.12 + Math.random() * 0.76,
        y: 0.18 + Math.random() * 0.64,
    }));

    const [scan, setScan] = useState(null);
    const gestureRef = useRef(null);

    const getPoint = (element, x, y) => {
        const rect = element.getBoundingClientRect();

        const px = Math.max(0, Math.min(1, x));
        const py = Math.max(0, Math.min(1, y));

        const distance = Math.hypot(
            (px - target.x) * rect.width,
            (py - target.y) * rect.height
        );

        const radius = Math.max(
            24,
            Math.min(38, rect.width * 0.045)
        );

        const temperature =
            distance <= radius * 3
                ? "hot"
                : distance <= radius * 5
                    ? "warm"
                    : "cold";

        return {
            x: px,
            y: py,
            temperature,
            hit: distance <= radius,
        };
    };

    const readPointer = (event) => {
        const rect =
            event.currentTarget.getBoundingClientRect();

        return getPoint(
            event.currentTarget,
            (event.clientX - rect.left) / rect.width,
            (event.clientY - rect.top) / rect.height
        );
    };

    const checkPoint = async (point) => {
        if (disabled) return;

        if (!point.hit) {
            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title: "Не там!",
                text: "Шукай там, де тепло!",
                showConfirmButton: false,
                timer: 1800,
                timerProgressBar: true,
            });

            return;
        }

        await onCollect();
    };

    const handlePointerDown = (event) => {
        if (disabled || !event.isPrimary || event.button !== 0) {
            return;
        }

        gestureRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            moved: false,
        };

        event.currentTarget.setPointerCapture(event.pointerId);

        setScan(readPointer(event));
    };

    const handlePointerMove = (event) => {
        if (disabled || !event.isPrimary) return;

        const gesture = gestureRef.current;

        if (event.pointerType !== "mouse" && !gesture) {
            return;
        }

        if (gesture?.pointerId === event.pointerId) {
            const movement = Math.hypot(
                event.clientX - gesture.x,
                event.clientY - gesture.y
            );

            if (movement > 12) {
                gesture.moved = true;
            }
        }

        setScan(readPointer(event));
    };

    const handlePointerUp = (event) => {
        const gesture = gestureRef.current;

        if (gesture?.pointerId !== event.pointerId) {
            return;
        }

        gestureRef.current = null;

        if (disabled) return;

        const point = readPointer(event);

        setScan(point);

        const movement = Math.hypot(
            event.clientX - gesture.x,
            event.clientY - gesture.y
        );

        if (!gesture.moved && movement <= 12) {
            checkPoint(point);
        }
    };

    const handleKeyDown = (event) => {
        if (disabled) return;

        let x = scan?.x ?? 0.5;
        let y = scan?.y ?? 0.5;

        switch (event.key) {
            case "ArrowLeft":
                x -= 0.035;
                break;
            case "ArrowRight":
                x += 0.035;
                break;
            case "ArrowUp":
                y -= 0.035;
                break;
            case "ArrowDown":
                y += 0.035;
                break;
            case "Enter":
            case " ":
                event.preventDefault();

                checkPoint(
                    getPoint(event.currentTarget, x, y)
                );

                return;
            default:
                return;
        }

        event.preventDefault();

        setScan(getPoint(event.currentTarget, x, y));
    };

    const colors = {
        cold: "#2563eb",
        warm: "#9333ea",
        hot: "#ef4444",
    };

    const color = colors[scan?.temperature || "cold"];

    const status = !scan
        ? "Починай пошуки!"
        : scan.hit
            ? "Дуже гаряче!"
            : scan.temperature === "hot"
                ? "Гаряче!"
                : scan.temperature === "warm"
                    ? "Тепліше..."
                    : "Холодно!";

    return (
        <section className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">

            <div className="rounded-3xl border border-blue-100 bg-white p-4 shadow-sm sm:p-8">

                <div className="text-center">
                    <h2 className="text-2xl font-black text-primary sm:text-4xl">
                        Холодно чи гаряче?
                    </h2>

                    <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-tertiary sm:text-base">
                        Десь під снігом захований святковий
                        чобіток. Води курсором або пальцем
                        по снігу та шукай найтепліше місце!
                    </p>
                </div>

                <div className="mt-5 flex justify-center">
                    <span
                        aria-live="polite"
                        style={{
                            color,
                            backgroundColor: `${color}15`,
                        }}
                        className="rounded-full px-5 py-2 text-sm font-black transition-colors duration-300"
                    >
                        {disabled ? "Зачекай..." : status}
                    </span>
                </div>

                <button
                    type="button"
                    disabled={disabled}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => {
                        gestureRef.current = null;
                    }}
                    onLostPointerCapture={() => {
                        gestureRef.current = null;
                    }}
                    onKeyDown={handleKeyDown}
                    aria-label="Знайти чобіток під снігом"
                    className="relative mt-5 block h-64 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-2xl border-2 border-blue-100 bg-slate-100 outline-none focus-visible:ring-4 focus-visible:ring-blue-300 disabled:opacity-60 sm:h-80 md:h-96"
                    style={{
                        backgroundColor: scan
                            ? `${color}18`
                            : "#e2e8f0",
                    }}
                >
                    <span
                        className="pointer-events-none absolute inset-0 transition-colors duration-150 motion-safe:animate-pulse"
                        style={{
                            background: scan
                                ? `radial-gradient(
                                    circle at ${scan.x * 100}% ${scan.y * 100}%,
                                    ${color}bb 0%,
                                    ${color}66 20%,
                                    ${color}22 45%,
                                    transparent 75%
                                )`
                                : "transparent",
                        }}
                    />

                    <span
                        className="pointer-events-none absolute inset-0"
                        style={{
                            backgroundImage: `
                                radial-gradient(
                                    circle,
                                    rgba(255,255,255,0.95) 2px,
                                    transparent 3px
                                ),
                                radial-gradient(
                                    circle,
                                    rgba(255,255,255,0.75) 3px,
                                    transparent 4px
                                ),
                                radial-gradient(
                                    circle,
                                    rgba(148,163,184,0.2) 1px,
                                    transparent 2px
                                )
                            `,
                            backgroundSize:
                                "23px 27px, 47px 39px, 13px 17px",
                            backgroundPosition:
                                "0 0, 13px 17px, 5px 9px",
                        }}
                    />

                    {!scan && (
                        <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-6xl text-white drop-shadow-md sm:text-8xl">
                                ❄
                            </span>

                            <span className="mt-3 rounded-xl bg-white/80 px-4 py-2 text-xs font-bold text-tertiary shadow-sm sm:text-sm">
                                Тут щось заховано...
                            </span>
                        </span>
                    )}

                </button>

                <p className="mt-4 text-center text-xs leading-5 text-slate-400 dark:text-tertiary sm:text-sm">
                    Синій — далеко. Червоний — близько.
                    Натисни, коли знайдеш найтепліше місце!
                </p>

            </div>

        </section>
    );
};
const Partners = () => {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const [partners, setPartners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const seasonBackground = getSeasonBackground();
    const showPartnerItem =
        canCollectBoots &&
        !hasFound("k9r4m7v2n8");
    useEffect(() => {
        let active = true;

        const loadPartners = async () => {
            try {
                const snapshot = await getDocs(
                    query(
                        collection(db, "publicProfiles"),
                        where("partner", "==", true)
                    )
                );

                if (!active) return;

                const items = snapshot.docs
                    .map((document) => ({
                        ...document.data(),
                        uid: document.id,
                    }))
                    .sort((a, b) =>
                        (a.login || "").localeCompare(
                            b.login || "",
                            "uk"
                        )
                    );

                setPartners(items);
            } catch (err) {
                if (!active) return;

                console.error(
                    "Помилка завантаження партнерів:",
                    err
                );

                setError(
                    "Не вдалося завантажити список партнерів."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        loadPartners();

        return () => {
            active = false;
        };
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-page">
            <Navbar />

            <main className="flex-1">

                {/* Паралакс та партнери */}
                <section
                    className="relative flex min-h-[440px] items-center justify-center bg-cover bg-center bg-no-repeat py-10 sm:min-h-[500px] sm:py-14 md:bg-fixed"
                    style={{
                        backgroundImage: `url(${seasonBackground})`,
                    }}
                >
                    <div className="absolute inset-0 bg-slate-950/50" />

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-950/30" />

                    <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">

                        {/* Заголовок */}
                        {/* Заголовок */}
                        <div className="text-center">
                            <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-100 sm:text-sm">
                                Партнерська програма RBoard
                            </span>

                            <h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
                                Наші партнери
                            </h1>

                            <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-7 text-white/90 sm:mt-5 sm:text-xl sm:leading-8">
                                Підтримуємо локальний бізнес. Розвиваємося разом.
                            </p>
                        </div>

                        {/* Список партнерів */}
                        <div className="mt-8 sm:mt-12">
                            {loading ? (
                                <div className="flex min-h-[240px] items-center justify-center">
                                    <div className="h-9 w-9 animate-spin rounded-full border-4 border-white/30 border-t-white" />
                                </div>
                            ) : error ? (
                                <div className="mx-auto max-w-md rounded-2xl bg-elevated p-6 text-center text-sm text-danger">
                                    {error}
                                </div>
                            ) : partners.length === 0 && !showPartnerItem ? (
                                <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl bg-elevated p-8 text-center">
                                    <Handshake
                                        size={36}
                                        strokeWidth={1.5}
                                        className="text-slate-400 dark:text-tertiary"
                                    />

                                    <p className="mt-3 text-sm font-medium text-tertiary">
                                        Інформація про партнерів поки відсутня.
                                    </p>
                                </div>
                            ) : (
                                <div className={
                                    showPartnerItem
                                        ? "grid auto-rows-fr grid-cols-[repeat(auto-fit,minmax(0,290px))] items-stretch justify-center gap-4 sm:gap-6"
                                        : "flex flex-wrap items-stretch justify-center gap-4 sm:gap-6"
                                }>

                                    {partners.map((partner) => (
                                        <Link
                                            key={partner.uid}
                                            to={`/user/${partner.uid}`}
                                            className="group relative flex w-full max-w-[290px] flex-col overflow-hidden rounded-3xl border border-white/60 dark:border-border bg-surface shadow-lg dark:shadow-black/40 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl focus-visible:ring-4 focus-visible:ring-blue-400 dark:focus-visible:ring-accent"
                                        >

                                            {/* Статус партнера */}
                                            <div className="flex items-center justify-center gap-1.5 bg-muted px-4 py-3">
                                                <BadgeCheck
                                                    size={15}
                                                    strokeWidth={2}
                                                    className="text-amber-600 dark:text-warning"
                                                />

                                                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-warning">
                                                    Партнер RBoard
                                                </span>
                                            </div>

                                            {/* Логотип партнера */}
                                            <div className="flex items-center justify-center px-6 pb-2 pt-5">
                                                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-white shadow-sm transition-all duration-300 group-hover:border-blue-300 dark:group-hover:border-accent-border sm:h-36 sm:w-36">
                                                    {partner.avatarUrl ? (
                                                        <img
                                                            src={partner.avatarUrl}
                                                            alt={partner.login || "Партнер"}
                                                            loading="lazy"
                                                            referrerPolicy="no-referrer"
                                                            className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                        />
                                                    ) : (
                                                        <UserRound
                                                            size={64}
                                                            strokeWidth={1.2}
                                                            className="text-slate-300"
                                                        />
                                                    )}
                                                </div>
                                            </div>

                                            {/* Назва та опис */}
                                            <div className="flex flex-1 flex-col items-center px-5 pb-5 pt-2 text-center">

                                                <h2 className="break-words text-xl font-black leading-tight tracking-tight text-primary transition-colors group-hover:text-blue-700 dark:group-hover:text-accent sm:text-2xl">
                                                    {partner.login || "Без імені"}
                                                </h2>

                                                {partner.bio?.trim() && (
                                                    <p className="mt-3 line-clamp-3 break-words text-sm leading-6 text-tertiary">
                                                        {partner.bio}
                                                    </p>
                                                )}

                                            </div>

                                            {/* Перехід до профілю */}
                                            <div className="mx-5 mt-auto border-t border-slate-100 dark:border-border">
                                                <div className="flex items-center justify-center gap-2 py-4 text-sm font-semibold text-secondary transition-colors group-hover:text-accent">

                                                    Переглянути профіль

                                                    <ArrowUpRight
                                                        size={17}
                                                        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                                    />

                                                </div>
                                            </div>

                                        </Link>
                                    ))}
                                    {showPartnerItem && (
                                        <button
                                            type="button"
                                            disabled={Boolean(claimingBootId)}
                                            onClick={() => claimItem("k9r4m7v2n8")}
                                            aria-label="Забрати чобіток"
                                            className="group relative flex min-h-[280px] w-full max-w-[290px] cursor-pointer touch-manipulation items-center justify-center overflow-hidden rounded-3xl border border-white/60 bg-white shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl active:scale-95 disabled:opacity-50 sm:min-h-[320px]"
                                        >
                                            <img
                                                src="/images/contest-boot.png"
                                                alt=""
                                                draggable={false}
                                                className="absolute inset-0 h-full w-full select-none object-contain p-6 drop-shadow-lg transition-transform duration-300 group-hover:scale-105"
                                            />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Переваги партнерства */}
                <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">

                    <div className="text-center">
                        <span className="text-xs font-bold uppercase tracking-widest text-accent sm:text-sm">
                            Можливості для бізнесу
                        </span>

                        <h2 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-5xl">
                            Що дає партнерство?
                        </h2>

                        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-secondary sm:text-lg sm:leading-8">
                            Додаткові можливості для представлення,
                            просування та розвитку вашого бізнесу на RBoard.
                        </p>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-5">

                        {benefits.map((benefit) => {
                            const Icon = benefit.icon;

                            return (
                                <div
                                    key={benefit.title}
                                    className={`relative rounded-2xl border p-4 shadow-sm dark:shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:hover:shadow-elevated sm:rounded-3xl sm:p-7 ${benefit.color}`}
                                >
                                    <div
                                        className={`flex h-10 w-10 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${benefit.iconColor}`}
                                    >
                                        <Icon
                                            size={23}
                                            strokeWidth={1.8}
                                        />
                                    </div>
                                    {benefit.title === "Унікальний дизайн" &&
                                        canCollectBoots &&
                                        !hasFound("z4n8k2v7p3") && (
                                            <button
                                                type="button"
                                                disabled={Boolean(claimingBootId)}
                                                onClick={() => claimItem("z4n8k2v7p3")}
                                                aria-label="Забрати чобіток"
                                                className="absolute right-3 top-3 z-10 h-12 w-12 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:right-5 sm:top-5 sm:h-16 sm:w-16"
                                            >
                                                <img
                                                    src="/images/contest-boot.png"
                                                    alt=""
                                                    draggable={false}
                                                    className="h-full w-full object-contain drop-shadow-md"
                                                />
                                            </button>
                                        )}
                                    <h3 className="mt-4 text-base font-bold leading-tight text-primary sm:mt-5 sm:text-xl">
                                        {benefit.title}
                                    </h3>

                                    <p className="mt-2 text-xs leading-5 text-secondary sm:mt-3 sm:text-base sm:leading-7">
                                        {benefit.description}
                                    </p>
                                </div>
                            );
                        })}

                    </div>
                </section>
                {canCollectBoots && !hasFound("a7k9v3m6r2") && (
                    <SnowSearch
                        onCollect={() => claimItem("a7k9v3m6r2")}
                        disabled={Boolean(claimingBootId)}
                    />
                )}
                {/* Блок співпраці */}
                <section className="border-t border-border bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">

                        <div className="overflow-hidden rounded-2xl border border-blue-100 dark:border-accent-border bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-accent-soft dark:via-surface dark:to-elevated p-5 shadow-sm dark:shadow-card sm:rounded-3xl sm:p-10">

                            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">

                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white sm:h-20 sm:w-20 sm:rounded-3xl">
                                        <Handshake
                                            size={32}
                                            strokeWidth={1.7}
                                        />
                                    </div>

                                    <div>
                                        <span className="text-xs font-bold uppercase tracking-widest text-accent">
                                            Співпраця з RBoard
                                        </span>

                                        <h2 className="mt-2 text-2xl font-black tracking-tight text-primary sm:text-3xl">
                                            Станьте частиною RBoard
                                        </h2>

                                        <p className="mt-2 max-w-xl text-sm leading-6 text-secondary sm:text-base sm:leading-7">
                                            Маєте власний бізнес або надаєте послуги?
                                            Зв'яжіться з нами, щоб обговорити
                                            можливості партнерства.
                                        </p>
                                    </div>

                                </div>

                                <Link
                                    to="/contacts"
                                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover sm:px-8 sm:py-4"
                                >
                                    Стати партнером
                                    <ArrowRight size={18} />
                                </Link>

                            </div>
                        </div>

                    </div>
                </section>

            </main>

            <Footer />
        </div>
    );
};

export default Partners;