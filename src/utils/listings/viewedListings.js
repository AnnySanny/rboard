import {
    doc,
    getDoc,
    setDoc,
    arrayUnion,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

const histories = new Map();
const listeners = new Set();
const emptyHistory = new Set();
const viewCounts = new Map();
const getStorageKey = (viewerId) =>
    `rboardPersonalViews_${viewerId}`;

const getHistory = (viewerId) => {
    if (histories.has(viewerId)) {
        return histories.get(viewerId);
    }

    const ids = new Set();

    try {
        const saved = JSON.parse(
            localStorage.getItem(
                getStorageKey(viewerId)
            ) || "[]"
        );

        if (Array.isArray(saved)) {
            saved.forEach((id) => ids.add(id));
        }

        // Підхоплюємо вже наявні перегляди
        const prefix = "rboardViewed_";
        const suffix = `_${viewerId}`;

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);

            if (
                key?.startsWith(prefix) &&
                key.endsWith(suffix) &&
                localStorage.getItem(key) === "1"
            ) {
                const id = key.slice(
                    prefix.length,
                    -suffix.length
                );

                if (id) ids.add(id);
            }
        }
    } catch {
        // LocalStorage може бути недоступний
    }

    const history = {
        ids,
        remoteIds: null,
        syncing: false,
        timer: null,
    };

    histories.set(viewerId, history);

    return history;
};

const saveHistory = (viewerId, ids) => {
    try {
        localStorage.setItem(
            getStorageKey(viewerId),
            JSON.stringify([...ids])
        );
    } catch {
        // Продовжуємо працювати з пам'яттю
    }
};

const notify = () => {
    listeners.forEach((listener) => listener());
};

export const subscribeViewedListings = (listener) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
};

export const getViewedListings = (viewerId) =>
    viewerId
        ? getHistory(viewerId).ids
        : emptyHistory;

const syncHistory = async (viewerId) => {
    if (!viewerId?.startsWith("user_")) return;

    const uid = viewerId.slice(5);

    if (auth.currentUser?.uid !== uid) return;

    const history = getHistory(viewerId);

    if (history.syncing) return;

    history.syncing = true;

    let success = false;

    try {
        const historyRef = doc(
            db,
            "users",
            uid,
            "activity",
            "viewedListings"
        );

        // Отримуємо історію один раз за сесію
        if (history.remoteIds === null) {
            const snapshot = await getDoc(historyRef);

            const remote = snapshot.data()?.ids;

            history.remoteIds = new Set(
                Array.isArray(remote) ? remote : []
            );

            history.ids = new Set([
                ...history.ids,
                ...history.remoteIds,
            ]);

            saveHistory(viewerId, history.ids);

            notify();
        }

        if (auth.currentUser?.uid !== uid) return;

        const pending = [...history.ids].filter(
            (id) => !history.remoteIds.has(id)
        );

        // Записуємо тільки нові перегляди
        if (pending.length > 0) {
            await setDoc(
                historyRef,
                {
                    ids: arrayUnion(...pending),
                },
                { merge: true }
            );

            pending.forEach((id) =>
                history.remoteIds.add(id)
            );
        }

        success = true;
    } catch (error) {
        console.error(
            "Помилка синхронізації переглядів:",
            error
        );
    } finally {
        history.syncing = false;

        if (
            success &&
            [...history.ids].some(
                (id) => !history.remoteIds.has(id)
            )
        ) {
            queueViewedListingsSync(viewerId);
        }
    }
};

export const queueViewedListingsSync = (viewerId) => {
    if (!viewerId?.startsWith("user_")) return;

    const history = getHistory(viewerId);

    if (history.syncing || history.timer) return;

    history.timer = setTimeout(() => {
        history.timer = null;

        void syncHistory(viewerId);
    }, 800);
};

export const markListingAsViewed = (
    viewerId,
    listingId
) => {
    if (!viewerId || !listingId) return;

    const history = getHistory(viewerId);

    if (!history.ids.has(listingId)) {
        history.ids = new Set([
            ...history.ids,
            listingId,
        ]);

        saveHistory(viewerId, history.ids);

        notify();
    }

    queueViewedListingsSync(viewerId);
};
export const getListingViewCount = (
    listingId,
    fallback = 0
) => Math.max(
    Number(fallback) || 0,
    viewCounts.get(listingId) ?? 0
);

export const updateListingViewCount = (
    listingId,
    count
) => {
    if (!listingId || !Number.isFinite(count)) return;

    const previous = viewCounts.get(listingId) ?? 0;

    if (count <= previous) return;

    viewCounts.set(listingId, count);

    notify();
};