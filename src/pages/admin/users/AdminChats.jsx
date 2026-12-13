
import { useCallback, useEffect, useRef, useState } from "react";
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy,
    limit,
    startAfter,
    writeBatch,
    deleteDoc,
} from "firebase/firestore";
import { Link, useSearchParams } from "react-router-dom";
import UserChats from "../../user/UserChats";
import { useChatNotifications } from "../../../context/ChatNotificationsContext";
import {
    ArrowLeft,
    Search,
    Trash2,
    LoaderCircle,
    MessageCircle,
    MessagesSquare,
    Users,
    RefreshCw,
    ChevronDown,
    UserRound,
    Eye,
    ShieldCheck,
} from "lucide-react";
import Swal from "sweetalert2";

import { db } from "../../../firebase";

const CHAT_PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 50;
const DELETE_BATCH_SIZE = 200;
const PROFILE_CACHE_TTL = 5 * 60 * 1000;
const formatDate = (value) => {
    const date =
        value?.toDate?.() ||
        (value instanceof Date ? value : null);

    if (!date) return "";

    return date.toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatTime = (value) => {
    const date =
        value?.toDate?.() ||
        (value instanceof Date ? value : null);

    if (!date) return "";

    return date.toLocaleTimeString("uk-UA", {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatDateTime = (value) => {
    const date = formatDate(value);
    const time = formatTime(value);

    return [date, time].filter(Boolean).join(" · ");
};

const getParticipantName = (participant) => {
    return participant?.profile?.login || "Видалений користувач";
};

const ParticipantAvatar = ({ participant, size = "md" }) => {
    const sizeClass =
        size === "sm"
            ? "h-9 w-9"
            : "h-11 w-11";

    return (
        <div
            className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent-border bg-accent-soft`}
        >
            {participant?.profile?.avatarUrl ? (
                <img
                    src={participant.profile.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                />
            ) : (
                <UserRound
                    size={size === "sm" ? 17 : 21}
                    className="text-accent"
                />
            )}
        </div>
    );
};

const ChatListItem = ({ chat, active, onClick }) => {
    const first = chat.users?.[0];
    const second = chat.users?.[1];

    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full rounded-2xl border p-3 text-left transition ${active
                ? "border-accent-border bg-accent-soft shadow-card"
                : "border-transparent bg-surface hover:border-border hover:bg-hover"
                }`}
        >
            <div className="flex items-start gap-3">
                <div className="relative h-11 w-[58px] shrink-0">
                    <div className="absolute left-0 top-0">
                        <ParticipantAvatar
                            participant={first}
                            size="sm"
                        />
                    </div>

                    <div className="absolute bottom-0 right-0 rounded-full border-2 border-surface">
                        <ParticipantAvatar
                            participant={second}
                            size="sm"
                        />
                    </div>
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <p
                            className={`min-w-0 truncate text-sm font-bold ${active ? "text-accent" : "text-primary"
                                }`}
                        >
                            {getParticipantName(first)}
                            <span className="mx-1 text-tertiary">↔</span>
                            {getParticipantName(second)}
                        </p>

                        <span className="shrink-0 text-[10px] text-tertiary">
                            {formatDate(chat.lastMessageAt || chat.createdAt)}
                        </span>
                    </div>

                    <p className="mt-1 truncate text-xs font-medium text-tertiary">
                        {chat.listingTitle || "Без назви оголошення"}
                    </p>

                    <p className="mt-1.5 truncate text-xs text-tertiary">
                        {chat.lastMessage || "Немає повідомлень"}
                    </p>
                </div>
            </div>
        </button>
    );
};

const MessageBubble = ({ message, chat }) => {
    const firstUid = chat.participants?.[0];
    const isFirst = message.senderId === firstUid;

    const participant = chat.users?.find(
        (user) => user.uid === message.senderId
    );

    return (
        <div
            className={`flex ${isFirst ? "justify-start" : "justify-end"
                }`}
        >
            <div className="max-w-[85%] sm:max-w-[75%]">
                <div
                    className={`rounded-2xl px-4 py-3 ${isFirst
                        ? "rounded-bl-md border border-border bg-surface text-primary"
                        : "rounded-br-md bg-brand text-on-brand"
                        }`}
                >
                    <p
                        className={`mb-1.5 text-[11px] font-bold ${isFirst ? "text-accent" : "text-blue-100"
                            }`}
                    >
                        {getParticipantName(participant)}
                    </p>

                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                        {message.text || "Повідомлення без тексту"}
                    </p>

                    <p
                        className={`mt-2 text-right text-[10px] ${isFirst ? "text-tertiary" : "text-blue-100"
                            }`}
                    >
                        {formatDateTime(message.createdAt)}
                    </p>
                </div>
            </div>
        </div>
    );
};

function AdminChatsModeration() {
    const [chats, setChats] = useState([]);
    const [selectedChatId, setSelectedChatId] = useState(null);

    const [messages, setMessages] = useState([]);
    const [chatCursor, setChatCursor] = useState(null);


    const [hasMoreChats, setHasMoreChats] = useState(false);
    const [hasMoreMessages, setHasMoreMessages] = useState(false);

    const [loadingChats, setLoadingChats] = useState(true);
    const [loadingMoreChats, setLoadingMoreChats] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [loadingMoreMessages, setLoadingMoreMessages] = useState(false);
    const [deletingChat, setDeletingChat] = useState(false);

    const [search, setSearch] = useState("");
    const [mobileChatOpen, setMobileChatOpen] = useState(false);
    const [error, setError] = useState("");

    const profilesCache = useRef(new Map());
    const messagesRequestId = useRef(0);
    const messageCursorRef = useRef(null);
    const messagesBottomRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const initializedRef = useRef(false);
    const chatsLoadingRef = useRef(false);
    const messagesLoadingRef = useRef(null);
    const selectedChat =
        chats.find((chat) => chat.id === selectedChatId) || null;

    const resolveUser = useCallback((uid) => {
        const cached = profilesCache.current.get(uid);

        if (
            cached &&
            Date.now() - cached.cachedAt < PROFILE_CACHE_TTL
        ) {
            return cached.promise;
        }

        const promise = (async () => {
            let profile = null;

            try {
                const snapshot = await getDoc(
                    doc(db, "publicProfiles", uid)
                );

                if (snapshot.exists()) {
                    profile = snapshot.data();
                }
            } catch (err) {
                console.error("Помилка профілю:", err);
                profilesCache.current.delete(uid);
            }

            return { uid, profile };
        })();

        profilesCache.current.set(uid, {
            promise,
            cachedAt: Date.now(),
        });

        return promise;
    }, []);

    const resolveChats = useCallback(
        async (documents) => {
            return Promise.all(
                documents.map(async (chatDocument) => {
                    const data = chatDocument.data();
                    const participants = Array.isArray(data.participants)
                        ? data.participants
                        : [];

                    const users = await Promise.all(
                        participants.map((uid) => resolveUser(uid))
                    );

                    return {
                        id: chatDocument.id,
                        ...data,
                        participants,
                        users,
                    };
                })
            );
        },
        [resolveUser]
    );

    const loadChats = useCallback(
        async (loadMore = false) => {
            if (chatsLoadingRef.current) return;

            chatsLoadingRef.current = true;

            if (loadMore) {
                setLoadingMoreChats(true);
            } else {
                setLoadingChats(true);
                setError("");
            }

            try {
                const chatsRef = collection(db, "chats");

                const constraints = [
                    orderBy("lastMessageAt", "desc"),
                ];

                if (loadMore && chatCursor) {
                    constraints.push(startAfter(chatCursor));
                }

                constraints.push(limit(CHAT_PAGE_SIZE));

                const snapshot = await getDocs(
                    query(chatsRef, ...constraints)
                );

                const resolved = await resolveChats(snapshot.docs);

                setChats((previous) => {
                    if (!loadMore) return resolved;

                    const knownIds = new Set(
                        previous.map((chat) => chat.id)
                    );

                    return [
                        ...previous,
                        ...resolved.filter(
                            (chat) => !knownIds.has(chat.id)
                        ),
                    ];
                });

                setChatCursor(
                    snapshot.docs[snapshot.docs.length - 1] || null
                );

                setHasMoreChats(snapshot.size === CHAT_PAGE_SIZE);

                if (!loadMore) {
                    setSelectedChatId((previous) => {
                        if (resolved.some((chat) => chat.id === previous)) {
                            return previous;
                        }

                        return resolved[0]?.id || null;
                    });
                }
            } catch (err) {
                console.error("Помилка завантаження чатів:", err);
                setError("Не вдалося завантажити чати.");
            } finally {
                chatsLoadingRef.current = false;
                setLoadingChats(false);
                setLoadingMoreChats(false);
            }
        },
        [chatCursor, resolveChats]
    );

    useEffect(() => {
        if (initializedRef.current) return;

        initializedRef.current = true;
        loadChats(false);
    }, [loadChats]);

    const loadMessages = useCallback(
        async (chatId, loadMore = false) => {
            if (!chatId) return;

            const requestId = messagesRequestId.current;

            if (
                messagesLoadingRef.current?.chatId === chatId &&
                messagesLoadingRef.current?.requestId === requestId
            ) {
                return;
            }

            messagesLoadingRef.current = {
                chatId,
                requestId,
            };

            if (loadMore) {
                if (!messageCursorRef.current) return;
                setLoadingMoreMessages(true);
            } else {
                setLoadingMessages(true);
                setMessages([]);
                messageCursorRef.current = null;
                setHasMoreMessages(false);
            }




            try {
                const messagesRef = collection(
                    db,
                    "chats",
                    chatId,
                    "messages"
                );

                const constraints = [
                    orderBy("createdAt", "desc"),
                ];

                if (loadMore && messageCursorRef.current) {
                    constraints.push(startAfter(messageCursorRef.current));
                }

                constraints.push(limit(MESSAGE_PAGE_SIZE));

                const snapshot = await getDocs(
                    query(messagesRef, ...constraints)
                );

                if (requestId !== messagesRequestId.current) {
                    return;
                }

                const items = snapshot.docs
                    .map((item) => ({
                        id: item.id,
                        ...item.data(),
                    }))
                    .reverse();

                if (loadMore) {
                    setMessages((previous) => {
                        const knownIds = new Set(
                            previous.map((item) => item.id)
                        );

                        return [
                            ...items.filter(
                                (item) => !knownIds.has(item.id)
                            ),
                            ...previous,
                        ];
                    });
                } else {
                    setMessages(items);
                }
                const nextCursor =
                    snapshot.docs[snapshot.docs.length - 1] || null;

                messageCursorRef.current = nextCursor;

                setHasMoreMessages(
                    snapshot.size === MESSAGE_PAGE_SIZE
                );
            } catch (err) {
                console.error("Помилка повідомлень:", err);

                if (requestId === messagesRequestId.current) {
                    Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                        icon: "error",
                        title: "Не вдалося завантажити повідомлення",
                        confirmButtonColor: "#2563eb",
                    });
                }
            } finally {
                if (
                    messagesLoadingRef.current?.chatId === chatId &&
                    messagesLoadingRef.current?.requestId === requestId
                ) {
                    messagesLoadingRef.current = null;
                }

                if (requestId === messagesRequestId.current) {
                    setLoadingMessages(false);
                    setLoadingMoreMessages(false);
                }
            }
        },
        []
    );
    useEffect(() => {
        messagesRequestId.current += 1;

        if (!selectedChatId) {
            setMessages([]);
            messageCursorRef.current = null;
            setHasMoreMessages(false);
            return;
        }

        loadMessages(selectedChatId, false);
    }, [selectedChatId, loadMessages]);

    useEffect(() => {
        if (!loadingMessages && selectedChatId) {
            messagesBottomRef.current?.scrollIntoView({
                behavior: "instant",
                block: "end",
            });
        }
    }, [selectedChatId, loadingMessages]);

    const handleSelectChat = (chatId) => {
        if (deletingChat) return;

        if (selectedChatId === chatId) {
            setMobileChatOpen(true);
            return;
        }

        setSelectedChatId(chatId);
        setMobileChatOpen(true);
    };

    const handleDeleteChat = async () => {
        if (!selectedChat || deletingChat) return;

        const chatId = selectedChat.id;

        const first = getParticipantName(
            selectedChat.users?.[0]
        );

        const second = getParticipantName(
            selectedChat.users?.[1]
        );

        const confirmation = await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
            icon: "warning",
            title: "Видалити чат?",
            html: `
        <div style="font-size:14px;line-height:1.7;color:rgb(var(--color-tertiary))">
          Ви збираєтеся видалити розмову
          <strong style="color:rgb(var(--color-primary))">${first.replace(/</g, "&lt;").replace(/>/g, "&gt;")} — ${second.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</strong>.
          <p style="margin-top:12px;color:rgb(var(--color-danger));font-weight:600">
            Усі повідомлення будуть видалені назавжди для обох користувачів.
          </p>
        </div>
      `,
            showCancelButton: true,
            confirmButtonText: "Видалити чат",
            cancelButtonText: "Скасувати",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
        });

        if (!confirmation.isConfirmed) return;

        setDeletingChat(true);

        try {
            const messagesRef = collection(
                db,
                "chats",
                chatId,
                "messages"
            );

            while (true) {
                const snapshot = await getDocs(
                    query(
                        messagesRef,
                        limit(DELETE_BATCH_SIZE)
                    )
                );

                if (snapshot.empty) break;

                const batch = writeBatch(db);

                snapshot.docs.forEach((documentSnapshot) => {
                    batch.delete(documentSnapshot.ref);
                });

                await batch.commit();
            }

            await deleteDoc(
                doc(db, "chats", chatId)
            );

            const remainingChats = chats.filter(
                (chat) => chat.id !== chatId
            );

            setChats(remainingChats);

            messagesRequestId.current += 1;

            setSelectedChatId(
                remainingChats[0]?.id || null
            );

            setMessages([]);
            setMobileChatOpen(false);

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Чат і повідомлення видалено",
                timer: 2300,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error("Помилка видалення чату:", err);

            await Swal.fire({ background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "error",
                title: "Не вдалося видалити чат",
                text: "Частину повідомлень уже могло бути видалено. Перевірте правила Firestore та повторіть операцію.",
                confirmButtonColor: "#2563eb",
            });
        } finally {
            setDeletingChat(false);
        }
    };

    const filteredChats = chats.filter((chat) => {
        const value = search.trim().toLowerCase();

        if (!value) return true;

        const names = (chat.users || [])
            .map((user) => getParticipantName(user))
            .join(" ");

        return [
            names,
            chat.listingTitle,
            chat.lastMessage,
            chat.id,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(value);
    });

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
                        Адміністрування
                    </p>

                    <h1 className="mt-2 text-3xl font-black tracking-tight text-primary">
                        Чати користувачів
                    </h1>

                    <p className="mt-2 text-sm text-tertiary">
                        Перегляд розмов та керування листуванням RBoard.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => loadChats(false)}
                    disabled={loadingChats || deletingChat}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-secondary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loadingChats ? "animate-spin" : ""}
                    />
                    Оновити
                </button>
            </div>

            <div className="grid h-[min(780px,calc(100vh-210px))] min-h-[530px] overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid-cols-[350px_minmax(0,1fr)]">
                <aside
                    className={`flex min-h-0 flex-col border-r border-border ${mobileChatOpen ? "hidden lg:flex" : "flex"
                        }`}
                >
                    <div className="border-b border-border p-4 sm:p-5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <MessagesSquare
                                    size={19}
                                    className="text-accent"
                                />

                                <h2 className="text-base font-black text-primary">
                                    Усі розмови
                                </h2>
                            </div>

                            <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                                {chats.length}
                            </span>
                        </div>

                        <div className="relative mt-4">
                            <Search
                                size={17}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Пошук за учасниками..."
                                className="w-full rounded-xl border border-border bg-input py-3 pl-10 pr-4 text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:bg-input focus:ring-2 focus:ring-accent/20"
                            />
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 space-y-1 overflow-y-auto managed-listing-scroll p-2.5">
                        {loadingChats ? (
                            <div className="flex items-center justify-center gap-2 py-12 text-sm text-tertiary">
                                <LoaderCircle
                                    size={18}
                                    className="animate-spin text-accent"
                                />
                                Завантаження чатів...
                            </div>
                        ) : error ? (
                            <p className="px-3 py-8 text-center text-sm text-danger">
                                {error}
                            </p>
                        ) : filteredChats.length === 0 ? (
                            <div className="px-4 py-12 text-center">
                                <MessageCircle
                                    size={30}
                                    className="mx-auto text-tertiary"
                                />

                                <p className="mt-3 text-sm font-medium text-tertiary">
                                    {search
                                        ? "Нічого не знайдено серед завантажених чатів"
                                        : "Чатів поки немає"}
                                </p>
                            </div>
                        ) : (
                            filteredChats.map((chat) => (
                                <ChatListItem
                                    key={chat.id}
                                    chat={chat}
                                    active={selectedChatId === chat.id}
                                    onClick={() => handleSelectChat(chat.id)}
                                />
                            ))
                        )}

                        {hasMoreChats && !loadingChats && (
                            <button
                                type="button"
                                onClick={() => loadChats(true)}
                                disabled={loadingMoreChats}
                                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-semibold text-accent transition hover:bg-accent-soft disabled:opacity-50"
                            >
                                {loadingMoreChats ? (
                                    <LoaderCircle
                                        size={15}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <ChevronDown size={15} />
                                )}

                                Завантажити ще
                            </button>
                        )}
                    </div>

                    <div className="border-t border-border px-5 py-3">
                        <p className="text-[11px] text-tertiary">
                            Показано {chats.length} чатів
                            {hasMoreChats ? " · Є ще розмови" : ""}
                        </p>
                    </div>
                </aside>

                <div
                    className={`min-h-0 flex-col ${mobileChatOpen ? "flex" : "hidden lg:flex"
                        }`}
                >
                    {selectedChat ? (
                        <>
                            <div className="border-b border-border bg-surface p-4 sm:px-6">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setMobileChatOpen(false)}
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-tertiary hover:bg-hover lg:hidden"
                                            aria-label="Повернутися до списку чатів"
                                        >
                                            <ArrowLeft size={19} />
                                        </button>

                                        <div className="hidden shrink-0 sm:block">
                                            <Users
                                                size={22}
                                                className="text-accent"
                                            />
                                        </div>

                                        <div className="min-w-0">
                                            <h2 className="truncate text-sm font-black text-primary sm:text-base">
                                                {getParticipantName(selectedChat.users?.[0])}
                                                {" ↔ "}
                                                {getParticipantName(selectedChat.users?.[1])}
                                            </h2>

                                            <p className="mt-1 truncate text-xs text-tertiary">
                                                {selectedChat.listingTitle ||
                                                    "Оголошення без назви"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                loadMessages(selectedChat.id, false)
                                            }
                                            disabled={loadingMessages || deletingChat}
                                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-tertiary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent disabled:opacity-50"
                                            title="Оновити повідомлення"
                                        >
                                            <RefreshCw
                                                size={17}
                                                className={
                                                    loadingMessages ? "animate-spin" : ""
                                                }
                                            />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleDeleteChat}
                                            disabled={deletingChat}
                                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-danger-border bg-danger-soft text-danger transition hover:border-danger-border hover:bg-danger/15 hover:text-danger disabled:opacity-50"
                                            title="Видалити чат"
                                        >
                                            {deletingChat ? (
                                                <LoaderCircle
                                                    size={17}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Trash2 size={17} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    {selectedChat.users?.map((user) => (
                                        <Link
                                            key={user.uid}
                                            to={`/dashboard/users/${encodeURIComponent(user.uid)}`}
                                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-semibold text-secondary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent"
                                        >
                                            <ParticipantAvatar
                                                participant={user}
                                                size="sm"
                                            />

                                            <span className="max-w-32 truncate">
                                                {getParticipantName(user)}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            <div
                                ref={messagesContainerRef}
                                className="min-h-0 flex-1 space-y-4 overflow-y-auto managed-listing-scroll bg-page/70 p-4 sm:p-6"
                            >
                                {loadingMessages ? (
                                    <div className="flex h-full items-center justify-center gap-2 text-sm text-tertiary">
                                        <LoaderCircle
                                            size={19}
                                            className="animate-spin text-accent"
                                        />
                                        Завантаження повідомлень...
                                    </div>
                                ) : (
                                    <>
                                        {hasMoreMessages && (
                                            <div className="flex justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        loadMessages(selectedChat.id, true)
                                                    }
                                                    disabled={loadingMoreMessages}
                                                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-semibold text-accent shadow-card transition hover:bg-accent-soft disabled:opacity-50"
                                                >
                                                    {loadingMoreMessages ? (
                                                        <LoaderCircle
                                                            size={15}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <ChevronDown size={15} />
                                                    )}

                                                    Старіші повідомлення
                                                </button>
                                            </div>
                                        )}

                                        {messages.length === 0 ? (
                                            <div className="flex h-full flex-col items-center justify-center text-center">
                                                <MessageCircle
                                                    size={36}
                                                    className="text-tertiary"
                                                />

                                                <p className="mt-4 text-sm font-medium text-tertiary">
                                                    У цьому чаті немає повідомлень
                                                </p>
                                            </div>
                                        ) : (
                                            messages.map((message) => (
                                                <MessageBubble
                                                    key={message.id}
                                                    message={message}
                                                    chat={selectedChat}
                                                />
                                            ))
                                        )}

                                        <div ref={messagesBottomRef} />
                                    </>
                                )}
                            </div>

                            <div className="flex items-center justify-center gap-2 border-t border-border bg-surface px-5 py-4">
                                <ShieldCheck
                                    size={17}
                                    className="text-accent"
                                />

                                <span className="text-xs font-medium text-tertiary">
                                    Режим перегляду · Адміністратор не може надсилати повідомлення
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft">
                                <Eye
                                    size={28}
                                    className="text-accent"
                                />
                            </div>

                            <h3 className="mt-5 text-lg font-black text-primary">
                                Оберіть розмову
                            </h3>

                            <p className="mt-2 max-w-xs text-sm leading-6 text-tertiary">
                                Виберіть чат зі списку, щоб переглянути
                                його повідомлення та учасників.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
export default function AdminChats() {
    const [searchParams, setSearchParams] = useSearchParams();

    const { unreadChatIds } = useChatNotifications();

    const isSupportMode =
        searchParams.get("mode") === "support";

    const unreadSupportCount = unreadChatIds.filter(
        (id) => id.startsWith("support_")
    ).length;

    const tabClass = (active) =>
        `flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
            active
                ? "bg-brand text-on-brand shadow-card"
                : "text-secondary hover:bg-hover"
        }`;

    return (
        <div className="space-y-5">

            <div className="flex flex-wrap items-center justify-between gap-3">

                {/* Вкладки */}
                <div className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-border bg-surface p-1.5 sm:w-auto">

                    <button
                        type="button"
                        onClick={() =>
                            setSearchParams({ mode: "support" })
                        }
                        className={tabClass(isSupportMode)}
                    >
                        <MessageCircle size={18} />

                        Мої чати

                        {unreadSupportCount > 0 && (
                            <span className="flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-xs font-bold text-white">
                                {unreadSupportCount}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setSearchParams({})}
                        className={tabClass(!isSupportMode)}
                    >
                        <ShieldCheck size={18} />
                        Усі чати
                    </button>
                </div>

                {isSupportMode && (
                    <Link
                        to="/dashboard/users"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-semibold text-accent transition hover:border-accent"
                    >
                        <Users size={18} />
                        Написати користувачу
                    </Link>
                )}
            </div>

            {isSupportMode ? (
                <UserChats adminView />
            ) : (
                <AdminChatsModeration />
            )}

        </div>
    );
}