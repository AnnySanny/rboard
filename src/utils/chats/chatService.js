
import {
    collection,
    doc,
    getDoc,
    limit,
    onSnapshot,
    orderBy,
    query,
    runTransaction,
    serverTimestamp,
    where,
    deleteDoc,
    getDocs,
    writeBatch,
    updateDoc,
    FieldPath,
    startAfter,
    getDocsFromServer,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

export const MAX_CHAT_MESSAGE_LENGTH = 1000;
const activeChatSubscriptions = new Map();
const CHAT_DETAILS_CACHE_TTL = 5 * 60 * 1000;
const CHAT_DETAILS_CACHE_LIMIT = 200;
export const CHAT_MESSAGES_PAGE_SIZE = 30;
const chatDetailsCache = new Map();

let chatDetailsCacheUid = null;

export const clearChatDetailsCache = (userId) => {
    if (chatDetailsCacheUid !== userId) return;

    chatDetailsCache.clear();
    chatDetailsCacheUid = null;
};

export const getCachedChatDoc = (
    userId,
    collectionName,
    id,
    { refresh = false } = {}
) => {
    if (
        !userId ||
        auth.currentUser?.uid !== userId
    ) {
        return Promise.reject(
            new Error("Сесія користувача змінилася.")
        );
    }

    // Не використовуємо кеш іншого акаунта
    if (chatDetailsCacheUid !== userId) {
        chatDetailsCache.clear();
        chatDetailsCacheUid = userId;
    }

    const key = `${collectionName}:${id}`;

    const cached = chatDetailsCache.get(key);

    if (
        cached &&
        (
            cached.pending ||
            (
                !refresh &&
                Date.now() < cached.expiresAt
            )
        )
    ) {
        return cached.promise;
    }

    const entry = {
        pending: true,
        expiresAt: 0,
        promise: null,
    };

    entry.promise = getDoc(
        doc(db, collectionName, id)
    )
        .then((snapshot) => {
            entry.pending = false;

            entry.expiresAt =
                Date.now() + CHAT_DETAILS_CACHE_TTL;

            return snapshot;
        })
        .catch((error) => {
            if (chatDetailsCache.get(key) === entry) {
                chatDetailsCache.delete(key);
            }

            throw error;
        });

    chatDetailsCache.delete(key);
    chatDetailsCache.set(key, entry);

    // Обмежуємо розмір кешу
    while (
        chatDetailsCache.size > CHAT_DETAILS_CACHE_LIMIT
    ) {
        const oldestKey =
            chatDetailsCache.keys().next().value;

        chatDetailsCache.delete(oldestKey);
    }

    return entry.promise;
};


export const getChatId = (listingId, userA, userB) => {
    if (!listingId || !userA || !userB) {
        throw new Error("Не вказано оголошення або учасників.");
    }

    if (userA === userB) {
        throw new Error("Неможливо створити чат із самим собою.");
    }

    const participants = [userA, userB].sort();

    return `${listingId}_${participants[0]}_${participants[1]}`;
};
export const getSupportChatId = (userUid) => {
    if (!userUid) {
        throw new Error("Не вказано користувача.");
    }

    return `support_${userUid}`;
};
export const getPartnerChatId = (
    partnerUid,
    clientUid
) => {

    if (
        !partnerUid ||
        !clientUid ||
        partnerUid === clientUid
    ) {
        throw new Error(
            "Некоректні учасники партнерського чату."
        );
    }

    return `partner_${partnerUid}_${clientUid}`;
};
export const chatTimestampToMillis = (value) => {
    if (!value) return 0;

    if (typeof value.toMillis === "function") {
        return value.toMillis();
    }

    if (value instanceof Date) {
        return value.getTime();
    }

    const parsed = new Date(value).getTime();

    return Number.isFinite(parsed) ? parsed : 0;
};

export const isChatUnread = (chat, userId) => {
    if (!chat || !userId) return false;

    if (!chat.lastMessageAt || !chat.lastSenderId) {
        return false;
    }

    if (chat.lastSenderId === userId) {
        return false;
    }

    const messageTime = chatTimestampToMillis(
        chat.lastMessageAt
    );

    const readTime = chatTimestampToMillis(
        chat.lastReadAt?.[userId]
    );

    return messageTime > readTime;
};

export const markChatAsRead = async (chatId, userId) => {
    if (!chatId || !userId) {
        throw new Error("Не вказано чат або користувача.");
    }

    const chatRef = doc(db, "chats", chatId);

    await updateDoc(
        chatRef,
        new FieldPath("lastReadAt", userId),
        serverTimestamp()
    );
};

export const subscribeUserChats = (
    userId,
    onData,
    onError
) => {
    if (!userId) return () => { };

    const subscriber = {
        onData,
        onError,
    };

    let entry = activeChatSubscriptions.get(userId);

    // Якщо підписка вже існує
    if (entry) {
        entry.subscribers.add(subscriber);

        // Одразу передаємо останні отримані дані
        if (entry.items !== null) {
            onData(entry.items);
        }

    } else {

        // Створюємо підписку лише один раз
        const chatsQuery = query(
            collection(db, "chats"),
            where(
                "participants",
                "array-contains",
                userId
            ),
            orderBy("lastMessageAt", "desc"),
            limit(50)
        );

        entry = {
            subscribers: new Set([subscriber]),
            items: null,
            unsubscribe: null,
        };

        activeChatSubscriptions.set(userId, entry);

        entry.unsubscribe = onSnapshot(
            chatsQuery,

            (snapshot) => {
                if (
                    activeChatSubscriptions.get(userId) !== entry
                ) {
                    return;
                }

                const chats = snapshot.docs.map((item) => ({
                    ...item.data(),
                    id: item.id,
                }));

                entry.items = chats;

                // Передаємо дані всім компонентам
                entry.subscribers.forEach((listener) => {
                    try {
                        listener.onData(chats);
                    } catch (error) {
                        console.error(
                            "Помилка обробки чатів:",
                            error
                        );
                    }
                });
            },

            (error) => {
                if (
                    activeChatSubscriptions.get(userId) !== entry
                ) {
                    return;
                }

                activeChatSubscriptions.delete(userId);

                entry.subscribers.forEach((listener) => {
                    listener.onError?.(error);
                });

                entry.subscribers.clear();
            }
        );
    }

    // Відписка конкретного компонента
    return () => {
        entry.subscribers.delete(subscriber);

        // Закриваємо підписку Firestore,
        // лише коли вона більше нікому не потрібна
        if (
            entry.subscribers.size === 0 &&
            activeChatSubscriptions.get(userId) === entry
        ) {
            activeChatSubscriptions.delete(userId);

            entry.unsubscribe?.();
        }
    };
};

export const subscribeChatMessages = (
    chatId,
    onData,
    onError
) => {
    if (!chatId) return () => { };

    const messagesQuery = query(
        collection(db, "chats", chatId, "messages"),
        orderBy("createdAt", "desc"),
        limit(CHAT_MESSAGES_PAGE_SIZE + 1)
    );

    return onSnapshot(
        messagesQuery,

        (snapshot) => {
            const pageDocs = snapshot.docs.slice(
                0,
                CHAT_MESSAGES_PAGE_SIZE
            );

            const messages = pageDocs
                .map((item) => ({
                    id: item.id,
                    ...item.data(),
                }))
                .reverse();

            const cursor =
                pageDocs[pageDocs.length - 1] || null;

            onData(messages, {
                cursor,

                hasMore:
                    snapshot.size > CHAT_MESSAGES_PAGE_SIZE,
            });
        },

        onError
    );
};
export const getOlderChatMessages = async (
    chatId,
    cursor
) => {
    if (!chatId || !cursor) {
        return {
            messages: [],
            cursor: null,
            hasMore: false,
        };
    }

    const messagesQuery = query(
        collection(db, "chats", chatId, "messages"),
        orderBy("createdAt", "desc"),
        startAfter(cursor),
        limit(CHAT_MESSAGES_PAGE_SIZE + 1)
    );

    const snapshot = await getDocsFromServer(
        messagesQuery
    );

    const pageDocs = snapshot.docs.slice(
        0,
        CHAT_MESSAGES_PAGE_SIZE
    );

    const messages = pageDocs
        .map((item) => ({
            id: item.id,
            ...item.data(),
        }))
        .reverse();

    return {
        messages,

        cursor:
            pageDocs[pageDocs.length - 1] || cursor,

        hasMore:
            snapshot.size > CHAT_MESSAGES_PAGE_SIZE,
    };
};
export const sendChatMessage = async ({
    listingId = null,
    recipientUid,
    senderUid,
    text,
    replyTo = null,
    chatType = "listing",
    supportUserUid = null,
    partnerUid = null,
}) => {
    const messageText = String(text || "").trim();
    const isSupportChat = chatType === "support";
    const isPartnerChat = chatType === "partner";

    const isListingChat = chatType === "listing";
    if (
        !messageText ||
        messageText.length > MAX_CHAT_MESSAGE_LENGTH
    ) {
        throw new Error(
            "Повідомлення має містити від 1 до 1000 символів."
        );
    }

    if (!["listing", "support", "partner"].includes(chatType)) {
        throw new Error("Невідомий тип чату.");
    }

    if (
        !senderUid ||
        !recipientUid ||
        (isListingChat && !listingId)
    ) {
        throw new Error("Недостатньо даних для надсилання.");
    }

    if (senderUid === recipientUid) {
        throw new Error("Неможливо написати самому собі.");
    }

    if (
        isSupportChat &&
        (
            !supportUserUid ||
            ![senderUid, recipientUid].includes(supportUserUid)
        )
    ) {
        throw new Error(
            "Не визначено учасника адміністративного чату."
        );
    }
    if (
        isPartnerChat &&
        (
            !partnerUid ||
            ![senderUid, recipientUid].includes(partnerUid) ||
            listingId !== null
        )
    ) {
        throw new Error(
            "Некоректні дані партнерського діалогу."
        );
    }

    const clientUid = isPartnerChat
        ? (
            senderUid === partnerUid
                ? recipientUid
                : senderUid
        )
        : null;
    // Визначаємо ID чату
    const chatId = isSupportChat
        ? getSupportChatId(supportUserUid)
        : isPartnerChat
            ? getPartnerChatId(
                partnerUid,
                clientUid
            )
            : getChatId(
                listingId,
                senderUid,
                recipientUid
            );

    const chatRef = doc(db, "chats", chatId);

    const messageRef = doc(
        collection(db, "chats", chatId, "messages")
    );

    await runTransaction(db, async (transaction) => {
        const chatSnapshot = await transaction.get(chatRef);

        let replyData = null;

        // Відповідь на повідомлення
        if (replyTo?.id) {
            if (!chatSnapshot.exists()) {
                throw new Error(
                    "Повідомлення для відповіді не знайдено."
                );
            }

            const originalRef = doc(
                db,
                "chats",
                chatId,
                "messages",
                replyTo.id
            );

            const originalSnapshot = await transaction.get(
                originalRef
            );

            if (!originalSnapshot.exists()) {
                throw new Error(
                    "Повідомлення для відповіді вже видалено."
                );
            }

            const original = originalSnapshot.data();

            replyData = {
                id: originalSnapshot.id,
                senderId: original.senderId,
                text: original.text,
            };
        }

        // Створення нового чату
        if (!chatSnapshot.exists()) {
            let newChatData;

            if (isSupportChat) {

                // Поки починати розмову може лише адміністратор
                if (senderUid === supportUserUid) {
                    throw new Error(
                        "Розпочати цей діалог може лише адміністрація."
                    );
                }

                newChatData = {
                    chatType: "support",
                    participants: [senderUid, recipientUid],
                    listingId: null,
                    listingTitle: null,
                };

            } else if (isPartnerChat) {

                // Першим розмову розпочинає клієнт.

                if (senderUid !== clientUid) {
                    throw new Error(
                        "Розпочати партнерський діалог може лише клієнт."
                    );
                }

                newChatData = {
                    chatType: "partner",

                    participants: [
                        clientUid,
                        partnerUid,
                    ],

                    listingId: null,

                    listingTitle: null,
                };

            } else {

                // Звичайний чат щодо оголошення
                const listingRef = doc(
                    db,
                    "listings",
                    listingId
                );

                const listingSnapshot = await transaction.get(
                    listingRef
                );

                if (!listingSnapshot.exists()) {
                    throw new Error("Оголошення не знайдено.");
                }

                const listing = listingSnapshot.data();

                if (
                    listing.status !== "approved" ||
                    listing.author?.uid !== recipientUid
                ) {
                    throw new Error(
                        "Неможливо розпочати листування щодо цього оголошення."
                    );
                }

                const expiresAt = listing.expiresAt?.toDate?.();

                if (expiresAt && expiresAt <= new Date()) {
                    throw new Error(
                        "Термін дії оголошення завершився."
                    );
                }

                newChatData = {
                    participants: [
                        senderUid,
                        recipientUid
                    ].sort(),
                    listingId,
                    listingTitle:
                        listing.title || "Оголошення",
                };
            }

            transaction.set(chatRef, {
                ...newChatData,
                lastMessage: messageText,
                lastMessageAt: serverTimestamp(),
                lastSenderId: senderUid,
                createdAt: serverTimestamp(),
            });

        } else {

            // Оновлення наявного чату
            const chat = chatSnapshot.data();

            if (
                !Array.isArray(chat.participants) ||
                chat.participants.length !== 2 ||
                !chat.participants.includes(senderUid) ||
                !chat.participants.includes(recipientUid) ||
                (chat.chatType ?? "listing") !== chatType
            ) {
                throw new Error(
                    "Немає доступу до цієї розмови."
                );
            }

            if (
                isSupportChat &&
                (
                    chat.participants[1] !== supportUserUid ||
                    chat.listingId !== null
                )
            ) {
                throw new Error(
                    "Некоректний адміністративний чат."
                );
            }

            if (
                isListingChat &&
                chat.listingId !== listingId
            ) {
                throw new Error(
                    "Оголошення не відповідає діалогу."
                );
            }
            if (
                isPartnerChat &&
                (
                    chat.participants[0] !== clientUid ||
                    chat.participants[1] !== partnerUid ||
                    chat.listingId !== null ||
                    chat.listingTitle !== null
                )
            ) {
                throw new Error(
                    "Некоректний партнерський діалог."
                );
            }
            transaction.update(chatRef, {
                lastMessage: messageText,
                lastMessageAt: serverTimestamp(),
                lastSenderId: senderUid,
            });
        }

        // Створення повідомлення
        const messageData = {
            senderId: senderUid,
            text: messageText,
            createdAt: serverTimestamp(),
            type: "text",
        };

        if (replyData) {
            messageData.replyTo = replyData;
        }

        transaction.set(messageRef, messageData);
    });

    return {
        chatId,
        messageId: messageRef.id,
    };
};


export const toggleMessageReaction = async (
    chatId,
    messageId,
    userId,
    emoji
) => {
    if (!chatId || !messageId || !userId || !emoji) {
        throw new Error("Недостатньо даних для реакції.");
    }

    const allowedReactions = [
        "👍",
        "👎",
        "😂",
        "❤️",
        "🔥",
        "🥰",
    ];

    if (!allowedReactions.includes(emoji)) {
        throw new Error("Непідтримувана реакція.");
    }

    const messageRef = doc(
        db,
        "chats",
        chatId,
        "messages",
        messageId
    );

    return runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(messageRef);

        if (!snapshot.exists()) {
            throw new Error("Повідомлення не знайдено.");
        }

        const reactions = {
            ...(snapshot.data().reactions || {}),
        };

        if (reactions[userId] === emoji) {
            delete reactions[userId];
        } else {
            reactions[userId] = emoji;
        }

        transaction.update(messageRef, {
            reactions,
        });
        return reactions;
    });
};

export const deleteChatForEveryone = async (chatId) => {
    if (!chatId) {
        throw new Error("Не вказано чат для видалення.");
    }

    const chatRef = doc(db, "chats", chatId);
    const messagesRef = collection(
        db,
        "chats",
        chatId,
        "messages"
    );

    const chatSnapshot = await getDoc(chatRef);

    if (!chatSnapshot.exists()) {
        throw new Error("Чат не знайдено.");
    }

    while (true) {
        const snapshot = await getDocs(
            query(messagesRef, limit(100))
        );

        if (snapshot.empty) break;

        const batch = writeBatch(db);

        snapshot.docs.forEach((message) => {
            batch.delete(message.ref);
        });

        await batch.commit();
    }

    await deleteDoc(chatRef);

    return true;
};
