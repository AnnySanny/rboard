import {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    Timestamp,
    where,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

const AUTHOR_CACHE_TTL = 5 * 60 * 1000;
const PARTNER_CACHE_TTL = 60 * 1000;
const MAX_CACHE_SIZE = 150;

const cache = new Map();
const pendingRequests = new Map();

const getCached = async (
    key,
    ttl,
    loader,
    isValid = () => true
) => {
    const cached = cache.get(key);

    if (
        cached &&
        cached.expiresAt > Date.now() &&
        isValid(cached.value)
    ) {
        return cached.value;
    }

    cache.delete(key);

    if (pendingRequests.has(key)) {
        return pendingRequests.get(key);
    }

    const request = (async () => {
        const { value, cacheable } = await loader();

        if (cacheable) {
            cache.set(key, {
                value,
                expiresAt: Date.now() + ttl,
            });

            while (cache.size > MAX_CACHE_SIZE) {
                const oldestKey = cache.keys().next().value;
                cache.delete(oldestKey);
            }
        }

        return value;
    })();

    pendingRequests.set(key, request);

    try {
        return await request;
    } finally {
        pendingRequests.delete(key);
    }
};

// Отримання публічної інформації про автора
export const getCachedListingAuthor = (authorUid) => {
    if (!authorUid) {
        return Promise.resolve(null);
    }

    const key = JSON.stringify([
        auth.currentUser?.uid || null,
        "author",
        authorUid,
    ]);

    return getCached(
        key,
        AUTHOR_CACHE_TTL,
        async () => {
            const snapshot = await getDoc(
                doc(db, "publicProfiles", authorUid)
            );

            const data = snapshot.exists()
                ? snapshot.data()
                : null;

            return {
                value: data
                    ? {
                        login: data.login || null,
                        avatarUrl: data.avatarUrl || null,
                    }
                    : null,

                cacheable: !snapshot.metadata.fromCache,
            };
        }
    );
};

// Отримання інших оголошень партнера
export const getCachedPartnerListingDocs = (
    partnerUid,
    partnerType
) => {
    if (!partnerUid || !partnerType) {
        return Promise.resolve([]);
    }

    const key = JSON.stringify([
        auth.currentUser?.uid || null,
        "partner",
        partnerUid,
        partnerType,
    ]);

    return getCached(
        key,
        PARTNER_CACHE_TTL,
        async () => {
            const snapshot = await getDocs(
                query(
                    collection(db, "listings"),
                    where("partnerUid", "==", partnerUid),
                    where("partnerType", "==", partnerType),
                    where("status", "==", "approved"),
                    where("expiresAt", ">", Timestamp.now()),
                    orderBy("expiresAt", "asc"),
                    limit(5)
                )
            );

            return {
                value: snapshot.docs,
                cacheable: !snapshot.metadata.fromCache,
            };
        },
        (docs) =>
            docs.every(
                (item) =>
                    item.data().expiresAt?.toMillis?.() >
                    Date.now()
            )
    );
};