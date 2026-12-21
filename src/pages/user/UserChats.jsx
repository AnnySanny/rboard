
import { useEffect, useMemo, useRef, useState } from "react";
import {
    useNavigate,
    useSearchParams,
    useLocation,
} from "react-router-dom";


import {
    LoaderCircle,
    AlertCircle,
    House,
    MessagesSquare,
} from "lucide-react";
import Swal from "sweetalert2";


import { useCurrentUser } from "../../context/CurrentUserContext";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";

import ChatSidebar from "../../components/chats/ChatSidebar";
import ChatWindow from "../../components/chats/ChatWindow";
import ListingDetailsModal from "../../components/listings/details/ListingDetailsModal";

import {
    getChatId,
    subscribeUserChats,
    subscribeChatMessages,
    sendChatMessage,
    isChatUnread,
    chatTimestampToMillis,
    markChatAsRead,
    deleteChatForEveryone,
    toggleMessageReaction,
    getCachedChatDoc,
    getOlderChatMessages,
    getSupportChatId,
} from "../../utils/chats/chatService";

const normalizeListing = (id, data) => {
    const toDate = (value) => {
        if (typeof value?.toDate === "function") {
            return value.toDate();
        }

        return value || null;
    };

    const city =
        typeof data.city === "object"
            ? data.city?.name || ""
            : data.city || "";

    return {
        ...data,
        id,
        category: data.category || data.type || "Інше",
        description: data.description || data.comment || "",
        location: data.location || city,
        createdAt: toDate(data.createdAt),
        expiresAt: toDate(data.expiresAt),
    };
};


const showChatSafetyWarning = async () => {
    const result = await Swal.fire({
        background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
        width: 480,
        padding: "28px 24px 24px",
        showClass: {
            popup: "swal2-show",
        },
        hideClass: {
            popup: "swal2-hide",
        },
        customClass: {
            popup: "rounded-3xl",
            actions: "w-full gap-3 mt-5",
            confirmButton: "rounded-xl",
            cancelButton: "rounded-xl",
        },
        html: `
      <div style="font-family:inherit;text-align:left">

        <div style="
          display:flex;
          justify-content:center;
          margin-bottom:16px;
        ">
          <div style="
            display:flex;
            align-items:center;
            justify-content:center;
            width:54px;
            height:54px;
            border-radius:17px;
            background:rgb(var(--color-accent-soft));
            color:rgb(var(--color-accent));
          ">
            <svg
              width="27"
              height="27"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </div>
        </div>

        <h2 style="
          margin:0;
          color:rgb(var(--color-primary));
          font-size:21px;
          font-weight:750;
          letter-spacing:-0.5px;
          text-align:center;
        ">
          Безпечне спілкування
        </h2>

        <p style="
          margin:9px auto 22px;
          max-width:350px;
          text-align:center;
          font-size:13px;
          line-height:1.65;
          color:rgb(var(--color-tertiary));
        ">
          Перед початком листування ознайомтеся
          з кількома простими правилами RBoard.
        </p>

        <div style="
          padding:5px 15px;
          border:1px solid rgb(var(--color-border));
          border-radius:16px;
          background:rgb(var(--color-muted));
        ">

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">1</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Спілкуйтеся за темою
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Використовуйте чат для обговорення
                оголошень та пов'язаних із ними питань.
              </p>
            </div>
          </div>

          <div style="
            height:1px;
            background:rgb(var(--color-border));
          "></div>

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">2</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Бережіть особисті дані
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Не передавайте паролі, коди підтвердження
                та конфіденційні платіжні дані.
              </p>
            </div>
          </div>

          <div style="
            height:1px;
            background:rgb(var(--color-border));
          "></div>

          <div style="
            display:flex;
            align-items:flex-start;
            gap:12px;
            padding:14px 0;
          ">
            <span style="
              display:flex;
              align-items:center;
              justify-content:center;
              flex-shrink:0;
              width:25px;
              height:25px;
              border-radius:9px;
              background:rgb(var(--color-accent) / 0.15);
              color:rgb(var(--color-accent));
              font-size:12px;
              font-weight:700;
            ">3</span>

            <div>
              <div style="
                font-size:13px;
                font-weight:700;
                color:rgb(var(--color-primary));
              ">
                Поважайте співрозмовника
              </div>

              <p style="
                margin:4px 0 0;
                font-size:12px;
                line-height:1.6;
                color:rgb(var(--color-tertiary));
              ">
                Дотримуйтеся ввічливості та
                <a
                  href="/rules"
                  target="_blank"
                  rel="noopener noreferrer"
                  style="
                    color:rgb(var(--color-accent));
                    font-weight:600;
                    text-decoration:none;
                  "
                >правил RBoard</a>.
              </p>
            </div>
          </div>
        </div>

        <div style="margin-top:19px">

          <label style="
            display:flex;
            align-items:center;
            gap:12px;
            min-height:46px;
            padding:11px 13px;
            border:1px solid rgb(var(--color-accent-border));
            border-radius:12px;
            background:rgb(var(--color-accent-soft));
            cursor:pointer;
          ">
            <input
              type="checkbox"
              id="chatSafetyAccepted"
              style="
                width:17px;
                height:17px;
                flex-shrink:0;
                margin:0;
                accent-color:rgb(var(--color-brand));
                cursor:pointer;
              "
            />

            <span style="
              font-size:13px;
              font-weight:650;
              color:rgb(var(--color-accent));
            ">
              Я ознайомився з правилами
            </span>
          </label>

          <label style="
            display:flex;
            align-items:center;
            gap:12px;
            min-height:42px;
            padding:10px 13px;
            margin-top:7px;
            border-radius:12px;
            cursor:pointer;
          ">
            <input
              type="checkbox"
              id="chatSafetyRemember"
              style="
                width:17px;
                height:17px;
                flex-shrink:0;
                margin:0;
                accent-color:rgb(var(--color-brand));
                cursor:pointer;
              "
            />

            <span style="
              font-size:12px;
              color:rgb(var(--color-tertiary));
            ">
              Більше не показувати це попередження
            </span>
          </label>

          <p
            id="chatSafetyError"
            style="
              display:none;
              margin:8px 0 0;
              padding-left:4px;
              font-size:12px;
              color:rgb(var(--color-danger));
            "
          >
            Спочатку підтвердьте ознайомлення з правилами.
          </p>
        </div>
      </div>
    `,
        showCancelButton: true,
        confirmButtonText: "Продовжити",
        cancelButtonText: "Скасувати",
        confirmButtonColor: "#2563eb",
        cancelButtonColor: "rgb(var(--color-muted))",
        reverseButtons: true,
        focusConfirm: false,
        buttonsStyling: true,
        didOpen: (popup) => {
            const confirmButton = popup.querySelector(
                ".swal2-confirm"
            );

            const cancelButton = popup.querySelector(
                ".swal2-cancel"
            );

            if (confirmButton) {
                Object.assign(confirmButton.style, {
                    borderRadius: "12px",
                    padding: "12px 24px",
                    fontSize: "13px",
                    fontWeight: "650",
                    boxShadow: "none",
                });
            }

            if (cancelButton) {
                Object.assign(cancelButton.style, {
                    borderRadius: "12px",
                    padding: "12px 24px",
                    fontSize: "13px",
                    fontWeight: "650",
                    color: "rgb(var(--color-secondary))",
                    boxShadow: "none",
                });
            }

            const accepted = popup.querySelector(
                "#chatSafetyAccepted"
            );

            const errorElement = popup.querySelector(
                "#chatSafetyError"
            );

            accepted?.addEventListener("change", () => {
                if (errorElement) {
                    errorElement.style.display = "none";
                }
            });
        },
        preConfirm: () => {
            const accepted = document.getElementById(
                "chatSafetyAccepted"
            )?.checked;

            const remember = document.getElementById(
                "chatSafetyRemember"
            )?.checked;

            if (!accepted) {
                const errorElement = document.getElementById(
                    "chatSafetyError"
                );

                if (errorElement) {
                    errorElement.style.display = "block";
                }

                return false;
            }

            return { remember: Boolean(remember) };
        },
    });

    return result.isConfirmed ? result.value : null;
};


const getErrorText = (error) => {
    if (error?.code === "permission-denied") {
        return "Немає дозволу на цю дію. Перевірте правила Firestore.";
    }

    return error?.message || "Сталася невідома помилка.";
};

export default function UserChats({ adminView = false }) {
    const {
        currentUser,
        profile,
        status,
    } = useCurrentUser();

    return (
        <UserChatsContent
            key={currentUser?.uid || "guest"}
            currentUser={currentUser}
            currentProfile={profile}
            authStatus={status}
            adminView={adminView}
        />
    );
}
const mergeChatMessages = (...groups) => {
    const messages = new Map();

    groups.forEach((group) => {
        group.forEach((message) => {
            messages.set(message.id, message);
        });
    });

    return [...messages.values()];
};
function UserChatsContent({
    currentUser,
    currentProfile,
    authStatus,
    adminView = false,
}) {
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const openedSupportChatRef = useRef(null);
    useEffect(() => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });
    }, []);
    const [deletingChat, setDeletingChat] = useState(false);
    const navigate = useNavigate();
    const recipientUid = searchParams.get("to");
    const listingId = searchParams.get("listing");
    const directChatId = searchParams.get("chat");

    const openedDirectChatRef = useRef(null);
    const pendingReadRequestsRef = useRef(new Set());

    const [savedChats, setSavedChats] = useState([]);
    const [draftChat, setDraftChat] = useState(null);

    const [selectedChatId, setSelectedChatId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingOlderMessages, setLoadingOlderMessages] =
        useState(false);

    const [hasMoreOlderMessages, setHasMoreOlderMessages] =
        useState(false);

    const [messagesKey, setMessagesKey] =
        useState(null);

    const messageHistoryRef = useRef(null);
    const [search, setSearch] = useState("");
    const [mobileChatOpen, setMobileChatOpen] = useState(false);

    const [loadingChats, setLoadingChats] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [openingChat, setOpeningChat] = useState(false);
    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");
    const displayError =
        authStatus === "error"
            ? "Не вдалося перевірити ваш профіль."
            : error;

    const [openedListing, setOpenedListing] = useState(null);
    const [loadingListing, setLoadingListing] = useState(false);



    // Список збережених чатів
    useEffect(() => {
        if (!currentUser?.uid) {
            setSavedChats([]);
            setLoadingChats(false);
            return;
        }

        let active = true;
        setLoadingChats(true);
        setError("");

        const unsubscribe = subscribeUserChats(
            currentUser.uid,
            async (documents) => {
                try {
                    const visibleChats = adminView
                        ? documents.filter(
                            (chat) => chat.chatType === "support"
                        )
                        : documents;

                    const prepared = await Promise.all(
                        visibleChats.map(async (chat) => {
                            const otherUid = chat.participants?.find(
                                (uid) => uid !== currentUser.uid
                            );
                            // Для користувача адміністрація не потребує
                            // завантаження профілю чи оголошення.
                            if (
                                chat.chatType === "support" &&
                                chat.participants?.[0] !== currentUser.uid
                            ) {
                                const unread = isChatUnread(chat, currentUser.uid);

                                return {
                                    ...chat,
                                    otherUser: {
                                        uid: otherUid || null,
                                        name: "Адміністрація RBoard",
                                        avatarUrl: null,
                                    },
                                    listing: {
                                        id: null,
                                        title: "Адміністративний діалог",
                                    },
                                    isUnread: unread,
                                    unreadCount: unread ? 1 : 0,
                                };
                            }
                            let profile = {};
                            let listingTitle =
                                chat.chatType === "support"
                                    ? "Адміністративний діалог"
                                    : chat.listingTitle || "Оголошення";

                            try {
                                const requests = [];

                                if (otherUid) {
                                    requests.push(
                                        getCachedChatDoc(
                                            currentUser.uid,
                                            "publicProfiles",
                                            otherUid
                                        )
                                    );
                                } else {
                                    requests.push(Promise.resolve(null));
                                }

                                if (chat.listingId) {
                                    requests.push(
                                        getCachedChatDoc(
                                            currentUser.uid,
                                            "listings",
                                            chat.listingId
                                        )
                                    );
                                } else {
                                    requests.push(Promise.resolve(null));
                                }

                                const [profileSnapshot, listingSnapshot] =
                                    await Promise.all(requests);

                                if (profileSnapshot?.exists()) {
                                    profile = profileSnapshot.data();
                                }

                                if (listingSnapshot?.exists()) {
                                    listingTitle =
                                        listingSnapshot.data().title || listingTitle;
                                }
                            } catch (loadError) {
                                console.warn(
                                    "Не вдалося завантажити додаткові дані чату:",
                                    loadError
                                );
                            }

                            return {
                                ...chat,
                                otherUser: {
                                    uid: otherUid || null,
                                    name: profile.login || "Користувач RBoard",
                                    avatarUrl: profile.avatarUrl || null,
                                },
                                listing: {
                                    id: chat.listingId,
                                    title: listingTitle,
                                },
                                isUnread: isChatUnread(chat, currentUser.uid),
                                unreadCount: isChatUnread(chat, currentUser.uid) ? 1 : 0,
                            };
                        })
                    );

                    if (!active) return;

                    setSavedChats(prepared);
                    setLoadingChats(false);
                } catch (loadError) {
                    if (!active) return;

                    console.error(loadError);
                    setError(getErrorText(loadError));
                    setLoadingChats(false);
                }
            },
            (listenError) => {
                if (!active) return;

                console.error(
                    "Помилка отримання чатів:",
                    listenError
                );

                setError(getErrorText(listenError));
                setLoadingChats(false);
            }
        );

        return () => {
            active = false;
            unsubscribe();
        };
    }, [currentUser?.uid, adminView]);

    // Відкриття чату через кнопку "Написати автору"
    useEffect(() => {
        if (!recipientUid || !listingId || !currentUser?.uid) {
            return;
        }

        let active = true;

        const prepareConversation = async () => {
            setOpeningChat(true);
            setError("");

            try {
                if (currentUser.uid === recipientUid) {
                    throw new Error(
                        "Ви не можете написати самому собі."
                    );
                }

                const chatId = getChatId(
                    listingId,
                    currentUser.uid,
                    recipientUid
                );

                const listingSnapshot = await getCachedChatDoc(
                    currentUser.uid,
                    "listings",
                    listingId,
                    { refresh: true }
                );

                if (!active) return;

                if (!listingSnapshot.exists()) {
                    throw new Error("Оголошення не знайдено.");
                }

                const listing = listingSnapshot.data();

                if (listing.author?.uid !== recipientUid) {
                    throw new Error(
                        "Автор оголошення не збігається з отримувачем."
                    );
                }

                if (listing.status !== "approved") {
                    throw new Error(
                        "Оголошення недоступне для листування."
                    );
                }

                const expiresAt =
                    listing.expiresAt?.toDate?.() ||
                    (listing.expiresAt
                        ? new Date(listing.expiresAt)
                        : null);

                if (expiresAt && expiresAt <= new Date()) {
                    throw new Error(
                        "Термін дії оголошення завершився."
                    );
                }

                const profileSnapshot = await getCachedChatDoc(
                    currentUser.uid,
                    "publicProfiles",
                    recipientUid
                );

                if (!active) return;

                const profile = profileSnapshot.exists()
                    ? profileSnapshot.data()
                    : {};

                const prepared = {
                    id: chatId,
                    participants: [currentUser.uid, recipientUid].sort(),
                    listingId,
                    listingTitle: listing.title || "Оголошення",
                    otherUser: {
                        uid: recipientUid,
                        name:
                            profile.login ||
                            listing.authorName ||
                            "Користувач RBoard",
                        avatarUrl: profile.avatarUrl || null,
                    },
                    listing: {
                        id: listingId,
                        title: listing.title || "Оголошення",
                    },
                    lastMessage: "",
                    lastMessageAt: null,
                    unreadCount: 0,
                };

                setDraftChat(prepared);
                setSelectedChatId(chatId);
                setMobileChatOpen(true);
            } catch (prepareError) {
                if (!active) return;

                console.error(prepareError);
                setError(getErrorText(prepareError));
            } finally {
                if (active) setOpeningChat(false);
            }
        };

        prepareConversation();

        return () => {
            active = false;
        };
    }, [recipientUid, listingId, currentUser?.uid]);
    // Відкриття адміністративного діалогу
    useEffect(() => {
        if (
            !adminView ||
            !recipientUid ||
            !currentUser?.uid ||
            loadingChats ||
            currentUser.uid === recipientUid
        ) {
            return;
        }

        const chatId = getSupportChatId(recipientUid);
        const requestKey = `${location.key}:${chatId}`;

        // Не відкриваємо діалог повторно після кожного onSnapshot
        if (openedSupportChatRef.current === requestKey) {
            return;
        }

        // Спочатку перевіряємо вже завантажені чати
        const existingChat = savedChats.find(
            (chat) => chat.id === chatId
        );

        if (existingChat) {
            openedSupportChatRef.current = requestKey;

            setDraftChat(null);
            setSelectedChatId(chatId);
            setMobileChatOpen(true);
            setOpeningChat(false);

            return;
        }

        let active = true;

        const prepareSupportChat = async () => {
            setOpeningChat(true);
            setError("");

            try {
                // Перевіряємо, чи існує старий діалог,
                // який не потрапив до останніх 50 чатів
                const snapshot = await getCachedChatDoc(
                    currentUser.uid,
                    "chats",
                    chatId,
                    { refresh: true }
                );

                if (!active) return;

                const existingData = snapshot.exists()
                    ? snapshot.data()
                    : null;

                if (
                    existingData &&
                    (
                        existingData.chatType !== "support" ||
                        existingData.participants?.[0] !== currentUser.uid ||
                        existingData.participants?.[1] !== recipientUid
                    )
                ) {
                    throw new Error(
                        "Немає доступу до цього діалогу."
                    );
                }

                let recipient = location.state?.supportRecipient;

                // Завантажуємо профіль лише якщо не отримали
                // його під час переходу зі сторінки користувача
                if (recipient?.uid !== recipientUid) {
                    const profileSnapshot = await getCachedChatDoc(
                        currentUser.uid,
                        "publicProfiles",
                        recipientUid
                    );

                    if (!active) return;

                    const profile = profileSnapshot.exists()
                        ? profileSnapshot.data()
                        : {};

                    recipient = {
                        uid: recipientUid,
                        name:
                            profile.login || "Користувач RBoard",
                        avatarUrl: profile.avatarUrl || null,
                    };
                }

                const unread = isChatUnread(
                    existingData,
                    currentUser.uid
                );

                const prepared = {
                    ...existingData,

                    id: chatId,
                    chatType: "support",

                    participants: [
                        currentUser.uid,
                        recipientUid,
                    ],

                    listingId: null,
                    listingTitle: null,

                    otherUser: recipient,

                    listing: {
                        id: null,
                        title: "Адміністративний діалог",
                    },

                    lastMessage:
                        existingData?.lastMessage || "",

                    lastMessageAt:
                        existingData?.lastMessageAt || null,

                    isUnread: unread,
                    unreadCount: unread ? 1 : 0,

                    isPersisted: snapshot.exists(),
                };

                openedSupportChatRef.current = requestKey;

                setDraftChat(prepared);
                setSelectedChatId(chatId);
                setMobileChatOpen(true);

            } catch (error) {
                if (!active) return;

                console.error(error);
                setError(getErrorText(error));

            } finally {
                if (active) {
                    setOpeningChat(false);
                }
            }
        };

        prepareSupportChat();

        return () => {
            active = false;
        };

    }, [
        adminView,
        recipientUid,
        currentUser?.uid,
        loadingChats,
        savedChats,
        location.key,
        location.state,
    ]);
    // Об'єднуємо збережені чати й одну підготовлену розмову.
    // Коли чат з'явиться у Firestore, його чернетка зникне.
    const chats = useMemo(() => {
        if (!draftChat) return savedChats;

        const alreadySaved = savedChats.some(
            (chat) => chat.id === draftChat.id
        );

        return alreadySaved
            ? savedChats
            : [draftChat, ...savedChats];
    }, [draftChat, savedChats]);

    const selectedChat =
        chats.find((chat) => chat.id === selectedChatId) ||
        null;

    const selectedLastMessageTime = chatTimestampToMillis(
        selectedChat?.lastMessageAt
    );

    const selectedLastReadTime = chatTimestampToMillis(
        selectedChat?.lastReadAt?.[currentUser?.uid]
    );

    const selectedLastSenderId = selectedChat?.lastSenderId;

    useEffect(() => {
        if (!currentUser?.uid || !selectedChatId) return;

        const checkAndMarkRead = async () => {
            if (document.visibilityState !== "visible") {
                return;
            }

            if (!mobileChatOpen && window.innerWidth < 768) {
                return;
            }

            if (selectedLastSenderId === currentUser.uid) {
                return;
            }

            if (
                !selectedLastMessageTime ||
                selectedLastMessageTime <= selectedLastReadTime
            ) {
                return;
            }

            const requestKey = JSON.stringify([
                currentUser.uid,
                selectedChatId,
                selectedLastMessageTime,
            ]);

            // Такий запис уже виконується.
            if (pendingReadRequestsRef.current.has(requestKey)) {
                return;
            }

            pendingReadRequestsRef.current.add(requestKey);

            try {
                await markChatAsRead(
                    selectedChatId,
                    currentUser.uid
                );
            } catch (error) {
                console.error(
                    "Не вдалося позначити чат прочитаним:",
                    error
                );
            } finally {
                pendingReadRequestsRef.current.delete(requestKey);
            }
        };
        checkAndMarkRead();

        document.addEventListener(
            "visibilitychange",
            checkAndMarkRead
        );

        window.addEventListener("focus", checkAndMarkRead);

        return () => {
            document.removeEventListener(
                "visibilitychange",
                checkAndMarkRead
            );

            window.removeEventListener("focus", checkAndMarkRead);
        };
    }, [
        currentUser?.uid,
        selectedChatId,
        selectedLastMessageTime,
        selectedLastReadTime,
        selectedLastSenderId,
        mobileChatOpen,
    ]);

    const isSelectedChatSaved =
        savedChats.some(
            (chat) => chat.id === selectedChatId
        ) ||
        (
            draftChat?.id === selectedChatId &&
            draftChat?.isPersisted === true
        );

    const directChatExists = savedChats.some(
        (chat) => chat.id === directChatId
    );

    useEffect(() => {
        if (!directChatId || !directChatExists) return;

        if (openedDirectChatRef.current === directChatId) {
            return;
        }

        openedDirectChatRef.current = directChatId;

        setSelectedChatId(directChatId);
        setMobileChatOpen(true);
    }, [directChatId, directChatExists]);

    useEffect(() => {
        setMessages([]);
        setMessagesKey(null);
        setHasMoreOlderMessages(false);
        setLoadingOlderMessages(false);

        if (
            !isSelectedChatSaved ||
            !selectedChatId ||
            !currentUser?.uid
        ) {
            messageHistoryRef.current = null;
            setLoadingMessages(false);
            return;
        }

        let active = true;

        const session = {
            chatId: selectedChatId,
            uid: currentUser.uid,

            liveMessages: [],
            olderMessages: [],

            cursor: null,
            historyStarted: false,

            pendingRequest: null,
        };

        messageHistoryRef.current = session;

        setMessagesKey(
            JSON.stringify([
                session.uid,
                session.chatId,
            ])
        );

        setLoadingMessages(true);

        const unsubscribe = subscribeChatMessages(
            selectedChatId,

            (items, pagination) => {
                if (!active) return;

                const nextIds = new Set(
                    items.map((item) => item.id)
                );

                // Зберігаємо повідомлення, які вийшли
                // за межі останньої сторінки.
                if (
                    session.historyStarted &&
                    session.liveMessages.length > 0
                ) {
                    const firstOverlap =
                        session.liveMessages.findIndex(
                            (item) => nextIds.has(item.id)
                        );

                    if (firstOverlap > 0) {
                        const previousMessages =
                            session.liveMessages.slice(
                                0,
                                firstOverlap
                            );

                        session.olderMessages =
                            mergeChatMessages(
                                session.olderMessages,
                                previousMessages
                            );

                    } else if (firstOverlap === -1) {
                        // Якщо вибірки більше не перетинаються,
                        // відновлюємо коректну межу пагінації.
                        session.olderMessages = [];
                        session.historyStarted = false;
                        session.pendingRequest = null;

                        setLoadingOlderMessages(false);
                    }
                }

                session.liveMessages = items;

                if (!session.historyStarted) {
                    session.cursor = pagination.cursor;

                    setHasMoreOlderMessages(
                        pagination.hasMore &&
                        Boolean(pagination.cursor) &&
                        !pagination.cursor?.metadata.hasPendingWrites
                    );
                }

                setMessages(
                    mergeChatMessages(
                        session.olderMessages,
                        session.liveMessages
                    )
                );

                setLoadingMessages(false);
            },

            (listenError) => {
                if (!active) return;

                console.error(
                    "Помилка отримання повідомлень:",
                    listenError
                );

                setError(getErrorText(listenError));
                setLoadingMessages(false);
            }
        );

        return () => {
            active = false;

            if (messageHistoryRef.current === session) {
                messageHistoryRef.current = null;
            }

            unsubscribe();
        };

    }, [
        selectedChatId,
        isSelectedChatSaved,
        currentUser?.uid,
    ]);
    const handleLoadOlderMessages = async () => {
        const session = messageHistoryRef.current;

        if (
            !session ||
            session.pendingRequest ||
            !session.cursor ||
            !hasMoreOlderMessages ||
            session.chatId !== selectedChatId ||
            session.uid !== currentUser?.uid
        ) {
            return;
        }

        const request = {};

        session.pendingRequest = request;
        session.historyStarted = true;

        setLoadingOlderMessages(true);

        try {
            const result = await getOlderChatMessages(
                session.chatId,
                session.cursor
            );

            if (
                messageHistoryRef.current !== session ||
                session.pendingRequest !== request
            ) {
                return;
            }

            session.olderMessages = mergeChatMessages(
                result.messages,
                session.olderMessages
            );

            session.cursor = result.cursor;

            setMessages(
                mergeChatMessages(
                    session.olderMessages,
                    session.liveMessages
                )
            );

            setHasMoreOlderMessages(result.hasMore);

        } catch (error) {
            if (
                messageHistoryRef.current !== session ||
                session.pendingRequest !== request
            ) {
                return;
            }

            console.error(
                "Помилка завантаження історії:",
                error
            );

            setError(getErrorText(error));

        } finally {
            if (
                messageHistoryRef.current === session &&
                session.pendingRequest === request
            ) {
                session.pendingRequest = null;

                setLoadingOlderMessages(false);
            }
        }
    };
    const handleSelectChat = (chatId) => {
        setSelectedChatId(chatId);
        setMobileChatOpen(true);
        setError("");
    };

    const handleReportChat = async (chatId) => {
        if (!currentUser?.uid || !chatId) return;

        const chat = savedChats.find(
            (item) => item.id === chatId
        );

        if (!chat || !chat.participants?.includes(currentUser.uid)) {
            return;
        }

        const otherUid = chat.participants.find(
            (uid) => uid !== currentUser.uid
        );

        if (!otherUid) return;

        const otherName =
            chat.otherUser?.name || "Користувач RBoard";

        const reporterName =
            currentProfile?.login ||
            currentUser.displayName ||
            "Користувач RBoard";

        const reporterPhone =
            currentProfile?.phone || "";

        const complaintText = [
            "Скарга на листування в RBoard.",
            "",
            `Прошу адміністрацію перевірити чат між користувачами «${reporterName}» та «${otherName}» у зв'язку з можливим порушенням правил спілкування.`,
            "",
            `Заявник: ${reporterName}`,
            "",
            `Інший учасник: ${otherName}`,
            "",
            `Оголошення: ${chat.listing?.title || chat.listingTitle || "Без назви"}`,
            "",
            "Причина скарги:",
            "[Опишіть, які саме повідомлення або дії порушують правила RBoard]",
            "",
            "Прошу розглянути звернення та, у разі підтвердження порушення, вжити відповідних заходів.",
        ].join("\n");

        navigate("/contacts", {
            state: {
                chatComplaint: {
                    reporterUid: currentUser.uid,
                    name: reporterName,
                    phone: reporterPhone,
                    type: "Інше",
                    message: complaintText,
                    chatId,
                    reportedUid: otherUid,
                },
            },
        });
    };


    const handleDeleteChat = async (chatId) => {
        if (!chatId || deletingChat) return;

        const chat =
            savedChats.find((item) => item.id === chatId) ||
            (
                draftChat?.id === chatId &&
                    draftChat?.isPersisted === true
                    ? draftChat
                    : null
            );

        if (!chat) {
            await Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "info",
                title: "Розмову ще не створено",
                text: "Видаляти поки нічого. Чат створюється після першого повідомлення.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
            });

            return;
        }

        const result = await Swal.fire({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
            icon: "warning",
            title: "Видалити чат?",
            text: `Уся історія листування з користувачем «${chat.otherUser?.name || "Користувач RBoard"
                }» буде назавжди видалена для вас обох. Відновити повідомлення буде неможливо.`,
            showCancelButton: true,
            confirmButtonText: "Видалити",
            cancelButtonText: "Скасувати",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true,
        });

        if (!result.isConfirmed) return;

        setDeletingChat(true);

        try {
            await deleteChatForEveryone(chatId);

            setSavedChats((previous) =>
                previous.filter((item) => item.id !== chatId)
            );

            setDraftChat((previous) =>
                previous?.id === chatId ? null : previous
            );

            setSelectedChatId((previous) =>
                previous === chatId ? null : previous
            );

            setMessages([]);
            setMobileChatOpen(false);
            setError("");

            navigate(
                adminView
                    ? "/dashboard/chats?mode=support"
                    : "/user/chats",
                { replace: true }
            );

            await Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Чат видалено",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });
        } catch (error) {
            console.error("Помилка видалення чату:", error);

            await Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "error",
                title: "Не вдалося видалити чат",
                text:
                    error?.code === "permission-denied"
                        ? "Немає дозволу на видалення. Перевірте правила Firestore."
                        : error?.message ||
                        "Спробуйте ще раз.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
            });
        } finally {
            setDeletingChat(false);
        }
    };
    const notifyChatMessage = async (sentMessage, sender) => {
        try {
            const idToken = await sender.getIdToken();

            const response = await fetch(
                "/.netlify/functions/notify-chat-message",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${idToken}`,
                    },

                    body: JSON.stringify({
                        chatId: sentMessage.chatId,
                        messageId: sentMessage.messageId,
                    }),

                    keepalive: true,
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Telegram notification HTTP ${response.status}`
                );
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(
                    result.error || "Помилка Telegram-сповіщення"
                );
            }

        } catch (notificationError) {
            console.warn(
                "Telegram-сповіщення не надіслано:",
                notificationError
            );
        }
    };



    const handleSendMessage = async (chatId, text, replyTo = null) => {
        if (sending || !currentUser?.uid) return false;

        const chat = chats.find((item) => item.id === chatId);

        const isSupportChat = chat?.chatType === "support";

        if (
            !chat?.otherUser?.uid ||
            (!isSupportChat && !chat?.listing?.id)
        ) {
            setError("Недостатньо даних для надсилання.");
            return false;
        }

        setSending(true);
        setError("");

        try {
            const existingChat = savedChats.some(
                (item) => item.id === chatId
            );

            const safetyKey = `rboard_chat_safety_v1_${currentUser.uid}`;

            const warningDisabled =
                localStorage.getItem(safetyKey) === "true";

            let rememberChoice = false;

            if (!isSupportChat && !existingChat && !warningDisabled) {
                const confirmation = await showChatSafetyWarning();

                if (!confirmation) {
                    return false;
                }

                rememberChoice = confirmation.remember;
            }


            const sentMessage = await sendChatMessage({
                chatType: isSupportChat ? "support" : "listing",
                supportUserUid: isSupportChat
                    ? chat.participants[1]
                    : null,
                listingId: chat.listing?.id ?? null,
                recipientUid: chat.otherUser.uid,
                senderUid: currentUser.uid,
                text,
                replyTo,
            });

            // Telegram-сповіщення у фоновому режимі.
            if (!isSupportChat) {
                void notifyChatMessage(
                    sentMessage,
                    currentUser
                );
            }


            if (rememberChoice) {
                localStorage.setItem(safetyKey, "true");
            }

            return true;
        } catch (sendError) {
            console.error(
                "Помилка надсилання повідомлення:",
                sendError
            );

            await Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                icon: "error",
                title: "Повідомлення не надіслано",
                text: getErrorText(sendError),
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
            });

            return false;
        } finally {
            setSending(false);
        }
    };


    const handleReactMessage = async (chatId, messageId, emoji) => {
        if (
            !currentUser?.uid ||
            !chatId ||
            !messageId ||
            !emoji ||
            deletingChat
        ) {
            return;
        }

        const chat = savedChats.find(
            (item) => item.id === chatId
        );

        if (!chat?.participants?.includes(currentUser.uid)) {
            return;
        }

        try {
            const session = messageHistoryRef.current;

            const reactions = await toggleMessageReaction(
                chatId,
                messageId,
                currentUser.uid,
                emoji
            );

            if (
                session &&
                messageHistoryRef.current === session &&
                session.chatId === chatId &&
                session.uid === currentUser.uid &&
                session.olderMessages.some(
                    (message) => message.id === messageId
                )
            ) {
                session.olderMessages =
                    session.olderMessages.map((message) =>
                        message.id === messageId
                            ? {
                                ...message,
                                reactions,
                            }
                            : message
                    );

                setMessages(
                    mergeChatMessages(
                        session.olderMessages,
                        session.liveMessages
                    )
                );
            }
        } catch (error) {
            console.error("Помилка реакції:", error);

            Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "error",
                title: "Не вдалося зберегти реакцію",
                showConfirmButton: false,
                timer: 2500,
            });
        }
    };

    const handleOpenListing = async (id) => {
        if (
            !id ||
            loadingListing ||
            !currentUser?.uid
        ) {
            return;
        }

        setLoadingListing(true);

        try {
            const snapshot = await getCachedChatDoc(
                currentUser.uid,
                "listings",
                id
            );

            if (!snapshot.exists()) {
                throw new Error(
                    "Оголошення не знайдено."
                );
            }

            const normalized = normalizeListing(
                snapshot.id,
                snapshot.data()
            );

            setOpenedListing(normalized);

        } catch (listingError) {
            setError(
                getErrorText(listingError)
            );

        } finally {
            setLoadingListing(false);
        }
    };

    const handleSelectRelated = async (related) => {
        const id =
            typeof related === "string"
                ? related
                : related?.id;

        if (!id) return;

        setOpenedListing(null);
        await handleOpenListing(id);
    };
    const displayedMessages = useMemo(() => {
        if (!selectedChat || !currentUser?.uid) {
            return messages;
        }

        const otherUid = selectedChat.otherUser?.uid;

        const otherReadTime = chatTimestampToMillis(
            selectedChat.lastReadAt?.[otherUid]
        );

        return messages.map((message) => ({
            ...message,
            read:
                message.senderId === currentUser.uid &&
                otherReadTime > 0 &&
                chatTimestampToMillis(message.createdAt) <= otherReadTime,
        }));
    }, [messages, selectedChat, currentUser?.uid]);
    return (
        <div
            className={
                adminView
                    ? "flex w-full flex-col"
                    : "flex min-h-screen flex-col bg-page"
            }
        >
            {!adminView && <Navbar />}

            <main
                className={
                    adminView
                        ? "flex w-full flex-col text-primary"
                        : "flex w-full flex-1 flex-col px-3 py-5 text-primary sm:px-5 lg:px-8"
                }
            >
                <div className="mx-auto flex w-full max-w-[1500px] flex-col">
                    <div className="mb-4 hidden items-center justify-between md:flex">
                    </div>



                    {authStatus === "guest" && (
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="chat-auth-title"
                            className="fixed inset-0 z-[9999] flex items-center justify-center bg-overlay/60 px-4 backdrop-blur-md"
                        >
                            <div className="w-full max-w-sm rounded-3xl bg-surface p-7 text-center shadow-elevated sm:p-9">

                                {/* Іконка */}
                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-accent-soft text-accent">
                                    <MessagesSquare
                                        size={38}
                                        strokeWidth={1.8}
                                    />
                                </div>

                                {/* Заголовок */}
                                <h2
                                    id="chat-auth-title"
                                    className="mt-6 text-2xl font-black text-primary"
                                >
                                    Йой, ви ще не увійшли!
                                </h2>

                                {/* Опис */}
                                <p className="mt-3 text-sm leading-6 text-tertiary">
                                    Схоже, ви ще не увійшли до свого
                                    облікового запису RBoard.
                                    Щоб користуватися чатами та спілкуватися
                                    з авторами оголошень, перейдіть
                                    на головну сторінку й увійдіть у свій профіль.
                                </p>

                                {/* Кнопка */}
                                <button
                                    type="button"
                                    onClick={() => navigate("/")}
                                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3.5 text-sm font-bold text-on-brand transition hover:bg-brand-hover"
                                >
                                    <House size={18} />
                                    На головну
                                </button>

                                {/* Підказка */}
                                <p className="mt-5 text-xs leading-5 text-tertiary">
                                    Після входу ви зможете переглядати
                                    повідомлення та починати нові розмови.
                                </p>

                            </div>
                        </div>
                    )}

                    <div
                        data-hide-mobile-nav={
                            mobileChatOpen ? "" : undefined
                        }
                        className="rboard-mobile-chat-panel flex h-[min(750px,calc(100dvh-150px))] min-h-[450px] overflow-hidden rounded-2xl border border-border bg-surface shadow-card sm:rounded-3xl"
                    >
                        <ChatSidebar
                            chats={chats}
                            selectedChatId={selectedChatId}
                            onSelectChat={handleSelectChat}
                            search={search}
                            showTelegram={!adminView}
                            onSearchChange={setSearch}
                            className={`w-full shrink-0 border-r border-border md:w-[340px] lg:w-[380px] ${mobileChatOpen
                                ? "hidden md:flex"
                                : "flex"
                                }`}
                        />
                        <div
                            className={`min-h-0 min-w-0 flex-1 ${mobileChatOpen
                                ? "block"
                                : "hidden md:block"
                                }`}
                        >
                            <ChatWindow
                                chat={selectedChat}

                                messages={
                                    loadingMessages ||
                                        messagesKey !== JSON.stringify([
                                            currentUser?.uid,
                                            selectedChatId,
                                        ])
                                        ? []
                                        : displayedMessages
                                }

                                hasMoreOlderMessages={
                                    messagesKey === JSON.stringify([
                                        currentUser?.uid,
                                        selectedChatId,
                                    ]) && hasMoreOlderMessages
                                }

                                loadingOlderMessages={loadingOlderMessages}
                                currentUserAvatarUrl={currentProfile?.avatarUrl || null}
                                onLoadOlderMessages={handleLoadOlderMessages}
                                onReactMessage={handleReactMessage}
                                onDeleteChat={
                                    isSelectedChatSaved &&
                                        (
                                            selectedChat?.chatType !== "support" ||
                                            adminView
                                        )
                                        ? handleDeleteChat
                                        : undefined
                                }
                                onReportChat={
                                    isSelectedChatSaved &&
                                        !adminView &&
                                        currentProfile?.role !== "admin"
                                        ? handleReportChat
                                        : undefined
                                }
                                deletingChat={deletingChat}
                                currentUserId={currentUser?.uid || null}
                                onSendMessage={handleSendMessage}
                                onOpenListing={handleOpenListing}
                                onBack={() => setMobileChatOpen(false)}
                                showBackButton={mobileChatOpen}
                                sendingEnabled={
                                    Boolean(currentUser?.uid) &&
                                    Boolean(selectedChat) &&
                                    !sending &&
                                    !loadingMessages
                                }
                            />
                        </div>
                    </div>
                </div>

            </main>

            {(
                authStatus === "loading" ||
                openingChat ||
                loadingChats ||
                displayError
            ) && (
                    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-overlay/35 px-4 backdrop-blur-[3px]">

                        {displayError ? (
                            <div
                                role="alert"
                                className="w-full max-w-md rounded-3xl border border-danger-border bg-surface p-7 text-center shadow-elevated"
                            >
                                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger-soft text-danger">
                                    <AlertCircle size={32} />
                                </div>

                                <h3 className="text-xl font-black text-primary">
                                    Виникла помилка
                                </h3>

                                <p className="mt-3 break-words text-sm leading-7 text-secondary">
                                    {displayError}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (authStatus === "error") {
                                            navigate("/");
                                            return;
                                        }

                                        setError("");
                                    }}
                                    className="mt-6 w-full rounded-xl bg-brand px-5 py-3 text-sm font-bold text-on-brand transition hover:bg-brand-hover"
                                >
                                    Зрозуміло
                                </button>
                            </div>
                        ) : (
                            <div
                                role="status"
                                className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-border bg-surface px-8 py-10 text-center shadow-elevated"
                            >
                                <LoaderCircle
                                    size={42}
                                    className="animate-spin text-accent"
                                />

                                <h3 className="mt-6 text-lg font-black text-primary">
                                    {openingChat
                                        ? "Відкриваємо розмову"
                                        : "Завантажуємо чати"}
                                </h3>

                                <p className="mt-2 text-sm text-tertiary">
                                    Отримуємо необхідні дані...
                                </p>
                            </div>
                        )}

                    </div>
                )}

            {!adminView && <Footer />}


            {loadingListing && (
                <div
                    role="status"
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-overlay/30"
                >
                    <div className="flex items-center gap-3 rounded-2xl bg-surface px-5 py-4 text-sm font-semibold text-primary shadow-elevated">
                        <LoaderCircle
                            size={21}
                            className="animate-spin text-accent"
                        />
                        Завантажуємо оголошення...
                    </div>
                </div>
            )}

            {openedListing && (
                <ListingDetailsModal
                    listing={openedListing}
                    onClose={() => setOpenedListing(null)}
                    onSelectRelated={handleSelectRelated}
                />
            )}
        </div>
    );
}
