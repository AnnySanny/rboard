import {
    invalidateProfileListingsCache,
    invalidateProfileListingCache,
} from "./profileListingsCache";


const HOME_CACHE_DURATION = 5 * 60 * 1000;
const SEARCH_CACHE_DURATION = 3 * 60 * 1000;
const PARTNER_CACHE_DURATION = 10 * 60 * 1000;

const MAX_CACHE_ENTRIES = 20;

const listingsCache = new Map();

let partnerRosterCache = null;
const favoriteOverrides = new Map();

const FAVORITE_OVERRIDE_DURATION = 5 * 60 * 1000;
const MAX_FAVORITE_OVERRIDES = 500;

export const HOME_FAVORITE_EVENT =
    "rboard:favorite-changed";
// Отримання кешованих оголошень

export const readHomeListingsCache = (key) => {
    if (!key) return null;

    const cache = listingsCache.get(key);

    if (!cache) return null;

    const now = Date.now();

    const duration = cache.isSearching
        ? SEARCH_CACHE_DURATION
        : HOME_CACHE_DURATION;

    if (now - cache.loadedAt >= duration) {
        listingsCache.delete(key);
        return null;
    }

    // Перевіряємо актуальність оголошень

    const hasExpiredListings = cache.listings.some(
        (listing) =>
            listing.status !== "approved" ||
            !(listing.expiresAt instanceof Date) ||
            !(listing.expiresAt.getTime() > now)
    );

    if (hasExpiredListings) {
        listingsCache.delete(key);
        return null;
    }

    // Переміщуємо використаний кеш у кінець Map

    listingsCache.delete(key);
    listingsCache.set(key, cache);

    return cache;
};

// Збереження оголошень у кеш

export const saveHomeListingsCache = (key, data) => {
    if (!key) return;

    const duration = data.isSearching
        ? SEARCH_CACHE_DURATION
        : HOME_CACHE_DURATION;

    if (Date.now() - data.loadedAt >= duration) {
        return;
    }

    listingsCache.delete(key);

    listingsCache.set(key, data);

    // Видаляємо найстаріші комбінації фільтрів

    while (listingsCache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = listingsCache.keys().next().value;

        listingsCache.delete(oldestKey);
    }
};

// Отримання списку партнерів із кешу

export const readPartnerRosterCache = () => {
    if (!partnerRosterCache) return null;

    if (
        Date.now() - partnerRosterCache.loadedAt >=
        PARTNER_CACHE_DURATION
    ) {
        partnerRosterCache = null;
        return null;
    }

    return partnerRosterCache.uids;
};

// Збереження списку партнерів

export const savePartnerRosterCache = (uids) => {
    partnerRosterCache = {
        uids,
        loadedAt: Date.now(),
    };
};

// Повне очищення кешу оголошень

export const invalidateHomeListingsCache = () => {
    listingsCache.clear();

    invalidateProfileListingsCache();
};

// Очищення кешу партнерів

export const invalidatePartnerRosterCache = () => {
    partnerRosterCache = null;

    invalidateHomeListingsCache();
};
// Отримання останнього локального стану обраного

export const readHomeFavoriteOverride = (listingId, uid) => {
    const key = JSON.stringify([listingId, uid]);

    const item = favoriteOverrides.get(key);

    if (
        !item ||
        Date.now() - item.updatedAt >=
        FAVORITE_OVERRIDE_DURATION
    ) {
        return null;
    }

    return item.isFavorite;
};

// Оновлення обраного в усіх кешованих списках

export const updateHomeListingFavorite = (
    listingId,
    uid,
    isFavorite
) => {
    const key = JSON.stringify([listingId, uid]);

    favoriteOverrides.delete(key);

    favoriteOverrides.set(key, {
        isFavorite,
        updatedAt: Date.now(),
    });

    // Обмежуємо розмір кешу

    while (
        favoriteOverrides.size > MAX_FAVORITE_OVERRIDES
    ) {
        const oldestKey =
            favoriteOverrides.keys().next().value;

        favoriteOverrides.delete(oldestKey);
    }

    // Оновлюємо оголошення в усіх кешованих категоріях

    for (const [cacheKey, cache] of listingsCache) {
        if (
            !cache.listings.some(
                (listing) => listing.id === listingId
            )
        ) {
            continue;
        }

        const nextListings = cache.listings.map(
            (listing) => {
                if (listing.id !== listingId) {
                    return listing;
                }

                const favoriteUserIds = new Set(
                    Array.isArray(listing.favoriteUserIds)
                        ? listing.favoriteUserIds
                        : []
                );

                if (isFavorite) {
                    favoriteUserIds.add(uid);
                } else {
                    favoriteUserIds.delete(uid);
                }

                return {
                    ...listing,
                    favoriteUserIds: [...favoriteUserIds],
                };
            }
        );

        listingsCache.set(cacheKey, {
            ...cache,
            listings: nextListings,
        });
    }

    // Повідомляємо інші кнопки цього оголошення

    window.dispatchEvent(
        new CustomEvent(HOME_FAVORITE_EVENT, {
            detail: {
                listingId,
                uid,
                isFavorite,
            },
        })
    );
};
export const invalidateHomeListingCache = (listingId) => {
    if (!listingId) return;
    invalidateProfileListingCache(listingId);
    for (const [key, cache] of listingsCache) {
        const containsListing = cache.listings.some(
            (listing) => listing.id === listingId
        );

        const containsSearchListing = cache.searchBuffer?.some(
            (document) => document.id === listingId
        );

        const containsStandardListing = cache.standardBuffer?.some(
            (document) => document.id === listingId
        );

        if (
            containsListing ||
            containsSearchListing ||
            containsStandardListing
        ) {
            listingsCache.delete(key);
        }
    }
};