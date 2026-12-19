import { useState, useEffect, useRef } from "react";
import Swal from "sweetalert2";
import {
    Search,
    MessageCircle,
    UserRound,
    X,
    Send,
    ChevronRight,
    CheckCheck,
    CircleCheck,
    LoaderCircle,
} from "lucide-react";


import { auth } from "../../firebase";
import { useCurrentUser } from "../../context/CurrentUserContext";
// Налаштування підключення Telegram
const TELEGRAM_CACHE_TIME = 10 * 60 * 1000;
const TELEGRAM_COOLDOWN = 5000;

const getTelegramCacheKey = (uid) =>
    `rboard_telegram_link_${uid}`;


// Видалення кешу
const clearTelegramCache = (uid) => {
    try {
        localStorage.removeItem(getTelegramCacheKey(uid));
    } catch {
        // localStorage недоступний
    }
};

// Перевірка збереженого посилання
const getTelegramCache = (uid) => {
    try {
        const cached = JSON.parse(
            localStorage.getItem(getTelegramCacheKey(uid))
        );

        if (!cached) return null;

        const remaining = cached.expiresAt - Date.now();

        if (
            remaining > 5000 &&
            remaining <= TELEGRAM_CACHE_TIME &&
            typeof cached.url === "string" &&
            /^https:\/\/t\.me\/RBoard_Rakhiv_Bot\?start=link_[A-Za-z0-9_-]{32}$/.test(cached.url)
        ) {
            return cached.url;
        }
    } catch {
        // Пошкоджений або недоступний кеш
    }

    clearTelegramCache(uid);

    return null;
};

// Збереження посилання
const saveTelegramCache = (uid, url, expiresAt) => {
    try {
        localStorage.setItem(
            getTelegramCacheKey(uid),
            JSON.stringify({
                url,
                expiresAt,
            })
        );
    } catch {
        // Підключення працюватиме без кешу
    }
};
const formatTime = (value) => {
    if (!value) return "";

    const date =
        typeof value?.toDate === "function"
            ? value.toDate()
            : new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
        return date.toLocaleTimeString("uk-UA", {
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    return date.toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
    });
};

export default function ChatSidebar({
    chats = [],
    selectedChatId,
    onSelectChat,
    search = "",
    onSearchChange,
    className = "",
    showTelegram = true,
}) {
    // Telegram
    const {
        currentUser,
        profile,
        status,
    } = useCurrentUser();

    const telegramLoading =
        status === "loading";

    const telegramStatus =
        status === "ready"
            ? {
                connected: Boolean(profile?.telegramChatId),
                notifications: Boolean(profile?.telegramChatId),
            }
            : null;



    const [telegramConnecting, setTelegramConnecting] = useState(false);
    const [telegramError, setTelegramError] = useState("");
    const [telegramDisconnecting, setTelegramDisconnecting] = useState(false);
    const [telegramCooldown, setTelegramCooldown] = useState(false);

    const telegramRequestRef = useRef(false);

    // Знімаємо блокування через 5 секунд
    useEffect(() => {
        if (!telegramCooldown) return;

        const timer = setTimeout(() => {
            setTelegramCooldown(false);
        }, TELEGRAM_COOLDOWN);

        return () => clearTimeout(timer);
    }, [telegramCooldown]);

    // Після успішного підключення очищаємо кеш
    useEffect(() => {
        if (currentUser?.uid && profile?.telegramChatId) {
            clearTelegramCache(currentUser.uid);
        }
    }, [currentUser?.uid, profile?.telegramChatId]);

    // Підключення Telegram

    const handleConnectTelegram = async () => {
        if (
            telegramRequestRef.current ||
            telegramConnecting ||
            telegramCooldown ||
            profile?.telegramChatId
        ) return;

        const user = auth.currentUser;

        if (!user || user.uid !== currentUser?.uid) {
            setTelegramError(
                "Для підключення Telegram потрібно увійти в акаунт."
            );
            return;
        }

        telegramRequestRef.current = true;
        setTelegramCooldown(true);
        setTelegramError("");

        let telegramTab;

        try {
            // Відкриваємо вкладку під час натискання
            telegramTab = window.open("about:blank", "_blank");

            if (telegramTab) {
                telegramTab.opener = null;
            }

            // Спочатку перевіряємо кеш
            let telegramUrl = getTelegramCache(user.uid);

            // Якщо кешу немає — звертаємося до сервера
            if (!telegramUrl) {
                setTelegramConnecting(true);

                const idToken = await user.getIdToken();

                const requestStartedAt = Date.now();

                const response = await fetch(
                    "/.netlify/functions/create-telegram-link",
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${idToken}`,
                        },
                    }
                );

                const result = await response.json();

                if (
                    !response.ok ||
                    !result.success ||
                    !result.telegramUrl
                ) {
                    throw new Error(
                        result.error || "Не вдалося створити посилання."
                    );
                }

                // Перевіряємо, чи не змінився користувач
                if (auth.currentUser?.uid !== user.uid) {
                    telegramTab?.close();
                    return;
                }

                telegramUrl = result.telegramUrl;

                // Враховуємо термін дії токена на сервері
                const lifetime =
                    Number.isFinite(result.expiresAt) &&
                        Number.isFinite(result.serverTime)
                        ? Math.min(
                            TELEGRAM_CACHE_TIME,
                            result.expiresAt - result.serverTime
                        )
                        : TELEGRAM_CACHE_TIME;

                // Зберігаємо посилання в localStorage
                saveTelegramCache(
                    user.uid,
                    telegramUrl,
                    requestStartedAt + lifetime
                );
            }

            // Відкриваємо Telegram
            if (telegramTab && !telegramTab.closed) {
                telegramTab.location.replace(telegramUrl);
            } else {
                window.location.assign(telegramUrl);
            }

        } catch (error) {
            telegramTab?.close();

            console.error(
                "Помилка підключення Telegram:",
                error
            );

            setTelegramError(
                error.message || "Спробуйте ще раз."
            );

        } finally {
            telegramRequestRef.current = false;
            setTelegramConnecting(false);
        }
    };



    const handleDisconnectTelegram = async () => {
        if (telegramDisconnecting) return;

        const result = await Swal.fire({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
            icon: "warning",
            title: "Відв'язати Telegram?",
            html: `
            <div style="margin-top:8px">
                Ви більше не отримуватимете сповіщення
                про нові повідомлення в чатах RBoard.
                <br><br>
                <span style="color:rgb(var(--color-tertiary));font-size:13px">
                    Ви зможете повторно підключити Telegram у будь-який момент.
                </span>
            </div>
        `,
            showCancelButton: true,
            confirmButtonText: "Відв'язати",
            cancelButtonText: "Скасувати",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        const Toast = Swal.mixin({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
            toast: true,
            position: "top-end",
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            showClass: {
                popup: "swal2-noanimation",
            },
            hideClass: {
                popup: "",
            },
        });

        const user = auth.currentUser;

        if (!user) {
            Toast.fire({
                icon: "error",
                title: "Потрібно увійти в акаунт",
            });
            return;
        }

        setTelegramDisconnecting(true);
        setTelegramError("");

        try {
            const idToken = await user.getIdToken();

            const response = await fetch(
                "/.netlify/functions/unlink-telegram",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${idToken}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.error || "Не вдалося відв'язати Telegram."
                );
            }

            // Видаляємо старе посилання з кешу
            clearTelegramCache(user.uid);

            // onSnapshot автоматично оновить статус Telegram
            await Toast.fire({
                icon: "success",
                title: "Telegram успішно відв'язано",
            });

        } catch (error) {
            console.error("Помилка відв'язки Telegram:", error);

            Toast.fire({
                icon: "error",
                title: "Не вдалося відв'язати Telegram",
                text: error.message || "Спробуйте ще раз.",
            });
        } finally {
            setTelegramDisconnecting(false);
        }
    };


    const normalizedSearch = search
        .trim()
        .toLocaleLowerCase("uk-UA");

    const filteredChats = chats.filter((chat) => {
        const content = [
            chat.otherUser?.name,
            chat.listing?.title,
            chat.lastMessage,
        ]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase("uk-UA");

        return content.includes(normalizedSearch);
    });

    return (
        <aside
            className={`flex h-full min-h-0 flex-col bg-surface ${className}`}
        >
            <div className="shrink-0 border-b border-border px-4 pb-4 pt-5 sm:px-5">
                <div className="mb-5 flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-black tracking-tight text-primary">
                            Повідомлення
                        </h1>

                        <p className="mt-1 text-xs text-tertiary">
                            Ваші розмови на RBoard
                        </p>
                    </div>

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <MessageCircle size={21} />
                    </div>
                </div>

                <div className="relative">
                    <Search
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            onSearchChange(event.target.value)
                        }
                        placeholder="Знайти розмову..."
                        aria-label="Пошук діалогів"
                        className="h-11 w-full rounded-xl border border-border bg-input pl-10 pr-10 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:bg-input focus:ring-2 focus:ring-accent/20"
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            aria-label="Очистити пошук"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-tertiary hover:text-secondary"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
            </div>
            {/* Telegram-сповіщення */}
            {showTelegram && (
                <div className="shrink-0 px-4 py-2.5 sm:px-5">

                    {telegramLoading ? (
                        // Завантаження статусу
                        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted px-3 py-3">
                            <LoaderCircle
                                size={19}
                                className="animate-spin text-tertiary"
                            />

                            <p className="text-xs text-tertiary">
                                Перевіряємо Telegram...
                            </p>
                        </div>

                    ) : telegramStatus?.connected ? (
                        // Telegram підключено
                        <div className="space-y-1.5">

                            {/* Зелений блок */}
                            <div className="flex items-center gap-3 rounded-xl border border-success-border bg-success-soft/70 px-3 py-3">

                                {/* Іконка */}
                                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                                    <CheckCheck size={20} strokeWidth={2} />

                                </div>
                                {/* Текст */}
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-success">
                                        Telegram підключено
                                    </p>

                                    <p className="mt-0.5 text-[11px] leading-4 text-success">
                                        Сповіщення активовані
                                    </p>
                                </div>

                                {/* Статус */}
                                <CircleCheck
                                    size={19}
                                    className="shrink-0 text-success"
                                />

                            </div>

                            {/* Кнопка відв'язки */}
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleDisconnectTelegram}
                                    disabled={telegramDisconnecting}
                                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-tertiary transition hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {telegramDisconnecting ? (
                                        <LoaderCircle
                                            size={12}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <X size={12} />
                                    )}

                                    {telegramDisconnecting
                                        ? "Відв'язуємо..."
                                        : "Відв'язати Telegram"}
                                </button>
                            </div>

                        </div>
                    ) : (

                        // Telegram не підключено
                        <button
                            type="button"
                            onClick={handleConnectTelegram}
                            disabled={
                                telegramConnecting ||
                                telegramCooldown ||
                                status !== "ready" ||
                                !currentUser
                            }
                            className="group flex w-full items-center gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-3 py-3 text-left transition-all duration-200 hover:border-accent-border hover:bg-accent/15 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                        >

                            {/* Іконка */}
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition group-hover:bg-accent/20">
                                {telegramConnecting ? (
                                    <LoaderCircle
                                        size={19}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Send size={19} strokeWidth={1.8} />
                                )}
                            </div>

                            {/* Текст */}
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-primary">
                                    {telegramConnecting
                                        ? "Підключаємо Telegram..."
                                        : "Сповіщення в Telegram"}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium leading-4 text-accent">
                                    Потрібна підписка на нашого бота.
                                </p>
                                <p className="mt-0.5 text-[11px] leading-4 text-tertiary">
                                    Отримуйте повідомлення прямо в боті
                                </p>

                            </div>

                            {/* Стрілка */}
                            {!telegramConnecting && (
                                <ChevronRight
                                    size={18}
                                    className="shrink-0 text-accent transition-transform group-hover:translate-x-1"
                                />
                            )}

                        </button>
                    )}

                    {/* Помилка */}
                    {telegramError && (
                        <p
                            role="alert"
                            className="mt-2 text-xs text-danger"
                        >
                            {telegramError}
                        </p>
                    )}

                </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {filteredChats.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-tertiary">
                            <MessageCircle
                                size={30}
                                strokeWidth={1.5}
                            />
                        </div>

                        <h3 className="text-sm font-bold text-primary">
                            {search
                                ? "Нічого не знайдено"
                                : "Поки немає розмов"}
                        </h3>

                        <p className="mt-2 max-w-[240px] text-xs leading-6 text-tertiary">
                            {search
                                ? "Спробуйте інший пошуковий запит."
                                : "Коли ви почнете листування з автором оголошення, розмова з'явиться тут."}
                        </p>
                    </div>
                ) : (
                    <div className="py-2">
                        {filteredChats.map((chat) => {
                            const selected =
                                chat.id === selectedChatId;

                            const unread = chat.unreadCount || 0;

                            return (
                                <button
                                    key={chat.id}
                                    type="button"
                                    onClick={() => onSelectChat(chat.id)}
                                    className={`group relative flex w-full items-center gap-3 px-4 py-3.5 text-left transition sm:px-5 ${selected
                                        ? "bg-accent-soft"
                                        : unread > 0
                                            ? "bg-accent-soft/70 hover:bg-accent/15"
                                            : "bg-surface hover:bg-hover"
                                        }`}
                                >
                                    {selected && (
                                        <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-accent" />
                                    )}

                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent-soft">
                                        {chat.otherUser?.avatarUrl ? (
                                            <img
                                                src={chat.otherUser.avatarUrl}
                                                alt=""
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <UserRound
                                                size={23}
                                                className="text-accent"
                                            />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-bold text-primary">
                                                {chat.otherUser?.name ||
                                                    "Користувач RBoard"}
                                            </span>

                                            <span
                                                className={`shrink-0 text-[10px] ${unread > 0
                                                    ? "font-semibold text-accent"
                                                    : "text-tertiary"
                                                    }`}
                                            >
                                                {formatTime(chat.lastMessageAt)}
                                            </span>
                                        </div>

                                        <p className="mt-0.5 truncate text-[11px] font-medium text-accent">
                                            {chat.listing?.title ||
                                                "Оголошення"}
                                        </p>

                                        <div className="mt-1 flex items-center justify-between gap-2">
                                            <p
                                                className={`min-w-0 flex-1 truncate text-xs ${unread > 0
                                                    ? "font-semibold text-primary"
                                                    : "text-tertiary"
                                                    }`}
                                            >
                                                {chat.lastMessage || "Нова розмова"}
                                            </p>

                                            {unread > 0 && (
                                                <span
                                                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent"
                                                    title="Є непрочитані повідомлення"
                                                    aria-label="Непрочитані повідомлення"
                                                />
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </aside>
    );
}
