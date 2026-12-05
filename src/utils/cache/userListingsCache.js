import { Timestamp } from "firebase/firestore";

const CACHE_DURATION = 5 * 60 * 1000;

const CACHE_VERSION = 2;

const MAX_CACHE_ENTRIES = 10;

const MAX_CACHE_CHARS = 1500000;

const DEFAULT_QUERY_KEY = "default";

// Ключ кешу користувача

export const getCacheKey = (uid) =>
    `rboard:user-listings:v1:${uid}`;

// Відновлення Firestore Timestamp

const deserializeCache = (raw) => {

    return JSON.parse(raw, (key, value) => {

        if (value?.__rboardTimestamp === true) {

            return new Timestamp(
                value.seconds,
                value.nanoseconds
            );
        }

        return value;
    });
};

// Збереження Firestore Timestamp

const serializeCache = (data) => {

    return JSON.stringify(
        data,
        function (key, value) {

            const original = this[key];

            if (original instanceof Timestamp) {

                return {
                    __rboardTimestamp: true,
                    seconds: original.seconds,
                    nanoseconds: original.nanoseconds,
                };
            }

            return value;
        }
    );
};

// Перевірка актуальності кешу

const isValidCacheEntry = (entry) => {

    return Boolean(
        entry &&
        typeof entry.key === "string" &&
        Array.isArray(entry.listings) &&
        typeof entry.hasMore === "boolean" &&
        Number.isFinite(entry.cachedAt) &&
        Date.now() - entry.cachedAt < CACHE_DURATION &&
        (!entry.hasMore || entry.cursor)
    );
};

// Отримання всіх кешованих комбінацій

const readCacheEntries = (uid) => {

    if (!uid) return [];

    try {

        const raw = localStorage.getItem(
            getCacheKey(uid)
        );

        if (!raw) return [];

        const cached = deserializeCache(raw);

        // Новий формат кешу

        if (
            cached.version === CACHE_VERSION &&
            Array.isArray(cached.entries)
        ) {

            return cached.entries.filter(
                isValidCacheEntry
            );
        }

        // Підтримка старого формату кешу

        if (Array.isArray(cached.listings)) {

            const legacyEntry = {
                ...cached,
                key: DEFAULT_QUERY_KEY,
                buffer: [],
            };

            return isValidCacheEntry(legacyEntry)
                ? [legacyEntry]
                : [];
        }

        return [];

    } catch {

        return [];
    }
};

// Отримання конкретної комбінації

export const getCachedListings = (
    uid,
    queryKey = DEFAULT_QUERY_KEY
) => {

    const entries = readCacheEntries(uid);

    return entries.find(
        (entry) => entry.key === queryKey
    ) || null;
};

// Збереження конкретної комбінації

export const saveCachedListings = (
    session,
    queryKey = DEFAULT_QUERY_KEY
) => {

    if (!session?.uid) return;

    try {

        const entry = {

            key: queryKey,

            listings: session.items,

            cursor: session.cursor || null,

            hasMore: session.hasMore,

            cachedAt: session.cachedAt,

            buffer: Array.isArray(session.buffer)
                ? session.buffer
                : [],
        };

        if (!isValidCacheEntry(entry)) {
            return;
        }

        // Залишаємо інші актуальні комбінації

        let entries = readCacheEntries(
            session.uid
        ).filter(
            (item) => item.key !== queryKey
        );

        // Не зберігаємо надто великий набір

        if (
            serializeCache(entry).length <=
            MAX_CACHE_CHARS
        ) {

            // Остання збережена комбінація — перша

            entries.unshift(entry);
        }

        // Обмеження кількості комбінацій

        entries = entries.slice(
            0,
            MAX_CACHE_ENTRIES
        );

        const storageKey = getCacheKey(
            session.uid
        );

        // Обмеження загального розміру кешу

        while (entries.length > 0) {

            const raw = serializeCache({
                version: CACHE_VERSION,
                entries,
            });

            if (raw.length <= MAX_CACHE_CHARS) {

                try {

                    localStorage.setItem(
                        storageKey,
                        raw
                    );

                    return;

                } catch {

                    // Якщо сховище переповнене,
                    // прибираємо найстаріший запис
                }
            }

            entries.pop();
        }

        // Якщо жоден набір не вдалося зберегти

        localStorage.removeItem(storageKey);

    } catch (error) {

        console.warn(
            "Не вдалося кешувати оголошення:",
            error
        );
    }
};

// Очищення всього кешу користувача

export const invalidateUserListingsCache = (uid) => {

    if (!uid) return;

    try {

        localStorage.removeItem(
            getCacheKey(uid)
        );

    } catch {

        // localStorage може бути недоступним
    }
};

// Очищення однієї комбінації

export const invalidateUserListingsQueryCache = (
    uid,
    queryKey = DEFAULT_QUERY_KEY
) => {

    if (!uid) return;

    try {

        const entries = readCacheEntries(uid)
            .filter(
                (entry) => entry.key !== queryKey
            );

        if (entries.length === 0) {

            invalidateUserListingsCache(uid);

            return;
        }

        localStorage.setItem(
            getCacheKey(uid),

            serializeCache({
                version: CACHE_VERSION,
                entries,
            })
        );

    } catch {

        // localStorage може бути недоступним
    }
};