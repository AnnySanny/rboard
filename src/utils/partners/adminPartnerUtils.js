import {
    getPartnerSpecializationLabel,
} from "./partnerSpecializations";

export const PARTNER_STATUSES = {
    active: {
        label: "Активне",
        color: "text-emerald-600",
        dot: "bg-emerald-500",
        background: "bg-emerald-50",
    },
    paused: {
        label: "На паузі",
        color: "text-amber-600",
        dot: "bg-amber-500",
        background: "bg-amber-50",
    },
    terminated: {
        label: "Розірване",
        color: "text-red-600",
        dot: "bg-red-500",
        background: "bg-red-50",
    },
    unknown: {
        label: "Не визначено",
        color: "text-slate-500",
        dot: "bg-slate-400",
        background: "bg-slate-100",
    },
};

export const PARTNER_FEATURES = [
    {
        key: "analytics",
        label: "Розширена аналітика",
        shortLabel: "Аналітика",
    },
    {
        key: "recommendations",
        label: "Персональні рекомендації",
        shortLabel: "Рекомендації",
    },
    {
        key: "administration",
        label: "Адміністрування оголошень",
        shortLabel: "Адміністрування",
    },
];


// Визначення статусу

export const getPartnerStatus = (partner) => {

    const status = partner.partnershipStatus;

    if (["active", "paused", "terminated"].includes(status)) {
        return status;
    }

    // Сумісність із поточною структурою БД

    if (partner.active === true) {
        return "active";
    }

    if (partner.active === false) {
        return "terminated";
    }

    return "unknown";
};


// Перетворення дати

export const getPartnerDate = (value) => {

    if (!value) return null;

    const date =
        value?.toDate?.() ||
        (value instanceof Date
            ? value
            : new Date(value));

    return Number.isNaN(date.getTime())
        ? null
        : date;
};


export const formatPartnerDate = (value) => {

    const date = getPartnerDate(value);

    if (!date) return "Не вказано";

    return date.toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};


// Тривалість співпраці

export const getPartnerDuration = (partner) => {

    const start = getPartnerDate(
        partner.partnership?.startedAt
    );

    if (!start) return null;

    const end =
        partner.statusKey === "terminated"
            ? getPartnerDate(
                partner.partnership?.terminatedAt
            )
            : new Date();

    if (!end || end < start) return null;

    return Math.floor(
        (end.getTime() - start.getTime()) /
        (1000 * 60 * 60 * 24)
    );
};


// Тип оплати

export const PARTNER_PAYMENT_TYPES = [
    {
        value: "unknown",
        label: "Не визначено",
    },
    {
        value: "barter",
        label: "Бартер",
    },
    {
        value: "paid",
        label: "Оплата",
    },
];

export const getPartnerPaymentType = (partner) => {

    const paymentType =
        partner.partnership?.paymentType;

    return PARTNER_PAYMENT_TYPES.some(
        (item) => item.value === paymentType
    )
        ? paymentType
        : "unknown";
};

export const getPartnerPaymentLabel = (partner) => {

    return PARTNER_PAYMENT_TYPES.find(
        (item) =>
            item.value === getPartnerPaymentType(partner)
    )?.label || "Не визначено";

};


// Доступні можливості

export const getPartnerFeatures = (partner) => {

    return PARTNER_FEATURES.map((item) => ({

        ...item,

        enabled:
            partner.services?.[item.key] === true,

    }));

};


// Нормалізація документа Firestore

export const normalizeAdminPartner = (document) => {

    const data = document.data();

    const statusKey = getPartnerStatus(data);

    const legacyInactive =
        data.active === false &&
        !data.partnershipStatus;

    return {
        ...data,

        id: document.id,

        ownerUid:
            data.ownerUid || document.id,

        businessName:
            data.businessName?.trim() ||
            "Без назви",

        partnerType:
            data.partnerType || "",

        specializationLabel:
            getPartnerSpecializationLabel(
                data.partnerType
            ),

        statusKey,

        statusLabel:
            legacyInactive
                ? "Деактивовано"
                : PARTNER_STATUSES[statusKey].label,

        legacyInactive,
    };
};