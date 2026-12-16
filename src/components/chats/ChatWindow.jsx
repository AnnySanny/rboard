
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    UserRound,
    MessageCircle,
    ExternalLink,
    FileText,
    ChevronRight,
    Flag,
    Trash2,
    LoaderCircle,
    ChevronUp,
    ShieldCheck,
} from "lucide-react";
import { useContest } from "../../context/ContestContext";
import ChatMessage from "./ChatMessage";
import ChatComposer from "./ChatComposer";
import useUserPresence from "../../hooks/useUserPresence";
export default function ChatWindow({
    chat,
    messages = [],
    hasMoreOlderMessages = false,
    loadingOlderMessages = false,
    onLoadOlderMessages,
    currentUserId,
    onSendMessage,
    onReactMessage,
    onDeleteChat,
    onReportChat,
    deletingChat = false,
    onOpenListing,
    onBack,
    showBackButton = false,
    sendingEnabled = false,
    currentUserAvatarUrl = null,
}) {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const scrollRef = useRef(null);
    const historyAnchorRef = useRef(null);

    const isAdministration =
        chat?.chatType === "support" &&
        chat?.participants?.[1] === currentUserId;

    const presence = useUserPresence(
        chat?.otherUser?.uid
    );
    const chatId = chat?.id;

    const [replyTo, setReplyTo] = useState(null);
    const [highlightedMessageId, setHighlightedMessageId] = useState(null);
    const highlightTimeoutRef = useRef(null);

    useEffect(() => {
        setReplyTo(null);
        setHighlightedMessageId(null);

        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }
    }, [chatId]);

    useEffect(() => {
        return () => {
            if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current);
            }
        };
    }, []);

    const handleReply = (message) => {
        setReplyTo({
            id: message.id,
            senderId: message.senderId,
            text: message.text,
        });
    };
    const handleLoadOlderMessages = () => {
        const container = scrollRef.current;

        if (
            !container ||
            loadingOlderMessages ||
            !hasMoreOlderMessages ||
            !onLoadOlderMessages
        ) {
            return;
        }

        const firstMessage = container.querySelector(
            "[data-message-id]"
        );

        if (firstMessage) {
            historyAnchorRef.current = {
                chatId,

                messageId:
                    firstMessage.dataset.messageId,

                offset:
                    firstMessage.getBoundingClientRect().top -
                    container.getBoundingClientRect().top,
            };
        }

        void onLoadOlderMessages();
    };
    const jumpToMessage = (messageId) => {
        const target = Array.from(
            scrollRef.current?.querySelectorAll("[data-message-id]") || []
        ).find((element) => element.dataset.messageId === messageId);

        if (!target) {
            return;
        }

        target.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        setHighlightedMessageId(messageId);

        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }

        highlightTimeoutRef.current = setTimeout(() => {
            setHighlightedMessageId(null);
        }, 1800);
    };

    const firstMessageId = messages[0]?.id;

    const lastMessageId =
        messages[messages.length - 1]?.id;

    useLayoutEffect(() => {
        const container = scrollRef.current;

        if (!chatId || !container) return;

        const anchor = historyAnchorRef.current;

        if (anchor?.chatId === chatId) {
            if (loadingOlderMessages) return;

            const target = Array.from(
                container.querySelectorAll(
                    "[data-message-id]"
                )
            ).find(
                (element) =>
                    element.dataset.messageId ===
                    anchor.messageId
            );

            if (target) {
                const currentOffset =
                    target.getBoundingClientRect().top -
                    container.getBoundingClientRect().top;

                container.scrollTop +=
                    currentOffset - anchor.offset;
            }

            historyAnchorRef.current = null;

            return;
        }

        historyAnchorRef.current = null;

        container.scrollTop = container.scrollHeight;

    }, [
        chatId,
        messages.length,
        firstMessageId,
        lastMessageId,
        loadingOlderMessages,
    ]);

    if (!chat) {
        return (
            <div className="flex h-full flex-col items-center justify-center bg-[#f8faff] dark:bg-page px-6 text-center">
                <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-accent-soft text-accent">
                    <MessageCircle
                        size={43}
                        strokeWidth={1.5}
                    />
                </div>

                <h2 className="text-xl font-black text-primary">
                    Ваші повідомлення
                </h2>

                <p className="mt-3 max-w-sm text-sm leading-7 text-tertiary">
                    Оберіть розмову зі списку, щоб переглянути повідомлення.
                </p>
            </div>
        );
    }

    const otherUserName = isAdministration
        ? "Адміністрація"
        : chat.otherUser?.name || "Користувач RBoard";

    const profileUrl =
        !isAdministration && chat.otherUser?.uid
            ? `/user/${encodeURIComponent(chat.otherUser.uid)}`
            : null;

    const hasListing = Boolean(chat.listing?.id);
    const administrationUid =
        chat.chatType === "support"
            ? chat.participants?.[0]
            : null;

    const reactionParticipants = {
        [currentUserId]: {
            name:
                currentUserId === administrationUid
                    ? "Адміністрація"
                    : "Ви",

            avatarUrl: currentUserAvatarUrl,

            isAdministration:
                currentUserId === administrationUid,
        },

        [chat.otherUser?.uid]: {
            name:
                chat.otherUser?.uid === administrationUid
                    ? "Адміністрація"
                    : chat.otherUser?.name || "Користувач",

            avatarUrl: chat.otherUser?.avatarUrl,

            isAdministration:
                chat.otherUser?.uid === administrationUid,
        },
    };
    return (
        <section className="flex h-full min-h-0 flex-col bg-surface">
            <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-3 py-3 sm:px-5">
                {showBackButton && (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Повернутися до діалогів"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-secondary transition hover:bg-hover md:hidden"
                    >
                        <ArrowLeft size={21} />
                    </button>
                )}

                {profileUrl ? (
                    <Link
                        to={profileUrl}
                        title={`Переглянути профіль: ${otherUserName}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent-border bg-accent-soft transition hover:border-accent hover:ring-2 hover:ring-accent/20"
                    >
                        {chat.otherUser?.avatarUrl ? (
                            <img
                                src={chat.otherUser.avatarUrl}
                                alt={otherUserName}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <UserRound
                                size={23}
                                className="text-accent"
                            />
                        )}
                    </Link>
                ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-accent-border bg-accent-soft">
                        {isAdministration ? (
                            <ShieldCheck
                                size={23}
                                className="text-accent"
                            />
                        ) : (
                            <UserRound
                                size={23}
                                className="text-accent"
                            />
                        )}
                    </div>
                )}

                <div className="min-w-0 flex-1">
                    {profileUrl ? (
                        <Link
                            to={profileUrl}
                            className="block w-fit max-w-full truncate text-sm font-bold text-primary transition hover:text-accent"
                        >
                            {otherUserName}
                        </Link>
                    ) : (
                        <p className="truncate text-sm font-bold text-primary">
                            {otherUserName}
                        </p>
                    )}

                    <p
                        className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${presence.online
                            ? "text-success"
                            : "text-danger"
                            }`}
                    >
                        <span
                            className={`h-2 w-2 shrink-0 rounded-full ${presence.online
                                ? "bg-success"
                                : "bg-danger"
                                }`}
                        />

                        <span>{presence.text}</span>
                    </p>
                </div>


                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {profileUrl && (
                        <Link
                            to={profileUrl}
                            title="Переглянути профіль"
                            aria-label="Переглянути профіль"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-tertiary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent"
                        >
                            <ExternalLink size={17} />
                        </Link>
                    )}

                    {typeof onReportChat === "function" && (
                        <button
                            type="button"
                            onClick={() => onReportChat(chat.id)}
                            disabled={deletingChat}
                            title="Поскаржитися на чат"
                            aria-label="Поскаржитися на чат"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-tertiary transition hover:border-warning-border hover:bg-warning-soft hover:text-warning disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Flag size={17} strokeWidth={1.8} />
                        </button>
                    )}

                    {typeof onDeleteChat === "function" && (
                        <button
                            type="button"
                            onClick={() => onDeleteChat(chat.id)}
                            disabled={deletingChat}
                            title="Видалити чат для обох учасників"
                            aria-label="Видалити чат"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-tertiary transition hover:border-danger-border hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {deletingChat ? (
                                <LoaderCircle
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <Trash2 size={17} strokeWidth={1.8} />
                            )}
                        </button>
                    )}
                </div>


            </header>
            <div
                ref={scrollRef}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#f8faff] dark:bg-page px-2.5 py-3 sm:px-6 sm:py-5"
            >
                <div className="mx-auto flex max-w-4xl flex-col gap-2 sm:gap-4">
                    {hasListing && (
                        <button
                            type="button"
                            onClick={() =>
                                onOpenListing?.(chat.listing.id)
                            }
                            className="group mx-auto mb-4 w-full max-w-sm rounded-2xl border border-accent-border bg-surface p-4 text-left shadow-card transition hover:border-accent hover:shadow-elevated active:scale-[0.99]"
                        >
                            <div className="mb-3 flex items-center gap-2">
                                <FileText
                                    size={16}
                                    className="text-accent"
                                />

                                <span className="text-[11px] font-semibold uppercase tracking-wide text-tertiary">
                                    Розмова про оголошення
                                </span>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="break-words text-sm font-bold text-primary transition group-hover:text-accent">
                                        {chat.listing.title ||
                                            "Переглянути оголошення"}
                                    </p>

                                    <p className="mt-2 text-xs font-semibold text-accent">
                                        Переглянути деталі
                                    </p>
                                </div>

                                <ChevronRight
                                    size={19}
                                    className="shrink-0 text-accent transition group-hover:translate-x-1"
                                />
                            </div>
                        </button>
                    )}
                    {hasMoreOlderMessages && (
                        <div className="flex justify-center py-2">

                            <button
                                type="button"
                                onClick={handleLoadOlderMessages}
                                disabled={loadingOlderMessages}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-accent-border bg-surface px-4 py-2.5 text-xs font-semibold text-accent shadow-card transition hover:border-accent hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                            >
                                {loadingOlderMessages ? (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <ChevronUp size={16} />
                                )}

                                {loadingOlderMessages
                                    ? "Завантаження..."
                                    : "Завантажити старіші повідомлення"}

                            </button>

                        </div>
                    )}
                    {messages.length === 0 ? (
                        <div className="py-10 text-center">
                            <MessageCircle
                                size={32}
                                className="mx-auto text-tertiary"
                            />

                            <p className="mt-3 text-sm font-semibold text-secondary">
                                Розмову ще не розпочато
                            </p>

                            <p className="mt-1 text-xs text-tertiary">
                                Історії повідомлень поки немає.
                            </p>
                            {canCollectBoots && !hasFound("c4r8j2n6w5") && (
                                <div className="mt-5 flex justify-center">
                                    <button
                                        type="button"
                                        disabled={Boolean(claimingBootId)}
                                        onClick={() => claimItem("c4r8j2n6w5")}
                                        aria-label="Забрати чобіток"
                                        className="h-20 w-20 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-24 sm:w-24"
                                    >
                                        <img
                                            src="/images/contest-boot.png"
                                            alt=""
                                            draggable={false}
                                            className="h-full w-full object-contain drop-shadow-md"
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (

                        messages.map((message, index) => (
                            <div
                                key={message.id}
                                data-message-id={message.id}
                                className={`rounded-xl transition-colors duration-500 ${highlightedMessageId === message.id
                                    ? "bg-accent/15"
                                    : "bg-transparent"
                                    }`}
                            >
                                <ChatMessage
                                    message={message}
                                    reactionParticipants={reactionParticipants}
                                    isOwn={message.senderId === currentUserId}
                                    currentUserId={currentUserId}

                                    avatarUrl={
                                        message.senderId === currentUserId
                                            ? currentUserAvatarUrl
                                            : chat.otherUser?.avatarUrl
                                    }

                                    isAdministration={
                                        chat.chatType === "support" &&
                                        message.senderId === chat.participants?.[0]
                                    }

                                    showAvatar={
                                        index === 0 ||
                                        messages[index - 1]?.senderId !== message.senderId
                                    }

                                    onReact={(emoji) =>
                                        onReactMessage?.(chat.id, message.id, emoji)
                                    }
                                    onReply={handleReply}
                                    onJumpToReply={jumpToMessage}
                                />
                            </div>
                        ))

                    )}
                </div>
            </div>


            <ChatComposer
                key={chat.id}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                onSend={
                    sendingEnabled && onSendMessage
                        ? async (text) => {
                            const success = await onSendMessage(
                                chat.id,
                                text,
                                replyTo
                            );

                            if (success !== false) {
                                setReplyTo(null);
                            }

                            return success;
                        }
                        : undefined
                }
                deleting={deletingChat}
                disabled={!sendingEnabled || deletingChat}
            />

        </section>
    );
}
