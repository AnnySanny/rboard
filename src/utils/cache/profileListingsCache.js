const CACHE_DURATION = 5 * 60 * 1000;

const MAX_CACHE_ENTRIES = 20;

const profileListingsCache = new Map();

// Формування ключа кешу

export const getProfileListingsCacheKey = (
    profileUid,
    type
) => {
    if (!profileUid) return null;

    return JSON.stringify([
        profileUid,
        type,
    ]);
};

// Перевірка актуальності оголошення

const isActiveListing = (listing) => {
    if (
        listing.status !== "approved" ||
        !listing.expiresAt
    ) {
        return false;
    }

    const expiresAt =
        listing.expiresAt?.toDate?.() ||
        new Date(listing.expiresAt);

    return (
        !Number.isNaN(expiresAt.getTime()) &&
        expiresAt.getTime() > Date.now()
    );
};

// Отримання кешованого каталогу

export const readProfileListingsCache = (key) => {
    if (!key) return null;

    const cached = profileListingsCache.get(key);

    if (!cached) return null;

    if (
        Date.now() - cached.loadedAt >= CACHE_DURATION ||
        cached.listings.some(
            (listing) => !isActiveListing(listing)
        )
    ) {
        profileListingsCache.delete(key);

        return null;
    }

    // Переміщуємо використаний кеш у кінець Map

    profileListingsCache.delete(key);
    profileListingsCache.set(key, cached);

    return cached;
};

// Збереження каталогу

export const saveProfileListingsCache = (
    key,
    data
) => {
    if (
        !key ||
        Date.now() - data.loadedAt >= CACHE_DURATION
    ) {
        return;
    }

    profileListingsCache.delete(key);

    profileListingsCache.set(key, data);

    // Обмеження кількості кешованих каталогів

    while (
        profileListingsCache.size > MAX_CACHE_ENTRIES
    ) {
        const oldestKey =
            profileListingsCache.keys().next().value;

        profileListingsCache.delete(oldestKey);
    }
};

// Вибіркове очищення за ID оголошення

export const invalidateProfileListingCache = (
    listingId
) => {
    if (!listingId) return;

    for (const [key, cached] of profileListingsCache) {
        const containsListing = cached.listings.some(
            (listing) => listing.id === listingId
        );

        if (containsListing) {
            profileListingsCache.delete(key);
        }
    }
};

// Очищення всіх каталогів конкретного профілю

export const invalidateProfileListingsByUid = (
    profileUid
) => {
    if (!profileUid) return;

    for (const key of profileListingsCache.keys()) {
        const [cachedUid] = JSON.parse(key);

        if (cachedUid === profileUid) {
            profileListingsCache.delete(key);
        }
    }
};

// Повне очищення кешу

export const invalidateProfileListingsCache = () => {
    profileListingsCache.clear();
};