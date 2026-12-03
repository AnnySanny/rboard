const CACHE_DURATION = 5 * 60 * 1000;

let partnersCache = null;


// Отримання кешу

export const readAdminPartnersCache = (uid) => {

    if (
        !uid ||
        !partnersCache ||
        partnersCache.uid !== uid
    ) {
        return null;
    }

    if (
        Date.now() - partnersCache.cachedAt >=
        CACHE_DURATION
    ) {
        partnersCache = null;
        return null;
    }

    return partnersCache.partners;
};


// Збереження кешу

export const saveAdminPartnersCache = (
    uid,
    partners
) => {

    if (!uid || !Array.isArray(partners)) {
        return;
    }

    partnersCache = {
        uid,
        partners,
        cachedAt: Date.now(),
    };
};


// Очищення кешу

export const invalidateAdminPartnersCache = () => {

    partnersCache = null;

};