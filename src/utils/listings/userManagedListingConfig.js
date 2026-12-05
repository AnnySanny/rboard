import RealEstateDetails from "../../components/partners/realEstate/management/RealEstateDetails";

import ProductListingDetails from "../../components/partners/retail/management/ProductListingDetails";

import ProductManagedActions from "../../components/partners/retail/management/ProductManagedActions";

import RealEstateManagedSummary from "../../components/partners/realEstate/management/RealEstateManagedSummary";

import ProductManagedSummary from "../../components/partners/retail/management/ProductManagedSummary";

import FacebookVideo from "../../components/partners/realEstate/video/FacebookVideo";
// =====================================
// ЗВИЧАЙНІ ОГОЛОШЕННЯ
// =====================================

const STANDARD_CONFIG = {

    key: "standard",

    label: "Звичайне оголошення",

    getEditPath: (id) =>
        `/user/listings/${id}/edit`,

    Summary: null,

    Details: null,
    Video: null,
    Actions: null,

    canCopy: false,

    hasSpecifications: false,

    hasVideo: false,

};


// =====================================
// ПАРТНЕРСЬКІ ОГОЛОШЕННЯ
// =====================================

const PARTNER_CONFIG = {

    real_estate: {

        key: "real_estate",

        label: "Нерухомість",

        getEditPath: (id) =>
            `/user/partner/edit/real-estate/${id}`,

        Summary: RealEstateManagedSummary,

        Details: RealEstateDetails,
        Video: FacebookVideo,

        Actions: null,

        canCopy: false,

        hasSpecifications: true,

        hasVideo: true,

    },


    retail: {

        key: "retail",

        label: "Товар",

        getEditPath: (id) =>
            `/user/partner/edit/retail/${id}`,

        Summary: ProductManagedSummary,

        Details: ProductListingDetails,

        Actions: ProductManagedActions,
        Video: null,
        canCopy: true,

        hasSpecifications: true,

        hasVideo: false,

    },

};


// =====================================
// НЕПІДТРИМУВАНИЙ ТИП ПАРТНЕРСТВА
// =====================================

const UNKNOWN_PARTNER_CONFIG = {

    key: "unknown_partner",

    label: "Партнерське оголошення",

    getEditPath: null,

    Summary: null,

    Details: null,

    Video: null,

    Actions: null,

    canCopy: false,

    hasSpecifications: false,

    hasVideo: false,

};


// =====================================
// ОТРИМАННЯ КОНФІГУРАЦІЇ ОГОЛОШЕННЯ
// =====================================

export const getUserManagedListingConfig = (
    listing
) => {

    if (listing?.listingKind !== "partner") {

        return STANDARD_CONFIG;
    }

    const partnerType = listing.partnerType;

    if (
        Object.prototype.hasOwnProperty.call(
            PARTNER_CONFIG,
            partnerType
        )
    ) {

        return PARTNER_CONFIG[partnerType];
    }

    return UNKNOWN_PARTNER_CONFIG;
};


// =====================================
// МАРШРУТ РЕДАГУВАННЯ
// =====================================

export const getUserManagedListingEditPath = (
    listing
) => {

    if (!listing?.id) {
        return null;
    }

    const config =
        getUserManagedListingConfig(listing);

    return config.getEditPath
        ? config.getEditPath(
            encodeURIComponent(listing.id)
        )
        : null;
};