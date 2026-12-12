// =====================================
// РОБОТА З ДАТАМИ
// =====================================

export const getListingDate = (value) => {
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


export const formatListingDate = (
    value,
    compact = true
) => {
    const date = getListingDate(value);

    if (!date) {
        return "—";
    }

    if (compact) {
        return date.toLocaleDateString("uk-UA", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    }

    return date.toLocaleString("uk-UA", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};


// =====================================
// ПЕРЕВІРКА ТЕРМІНУ ПУБЛІКАЦІЇ
// =====================================

export const isListingExpired = (listing) => {
    if (listing?.status === "expired") {
        return true;
    }

    if (listing?.status !== "approved") {
        return false;
    }

    const expiresAt =
        getListingDate(listing.expiresAt);

    return Boolean(
        expiresAt &&
        expiresAt.getTime() <= Date.now()
    );
};


// =====================================
// СТАТУС ОГОЛОШЕННЯ
// =====================================

export const getListingStatusData = (
    listing
) => {
    if (isListingExpired(listing)) {
        return {
            label: "Термін закінчено",
            className:
                "border-border bg-muted text-secondary",
        };
    }

    switch (listing?.status) {
        case "approved":
            return {
                label: "Опубліковано",
                className:
                    "border-success-border bg-success-soft text-success",
            };

        case "cancelled":
            return {
                label: "Відхилено",
                className:
                    "border-danger-border bg-danger-soft text-danger",
            };
        case "partner_paused":
            return {
                label: "Призупинено",
                className:
                    "border-warning-border bg-warning-soft text-warning",
            };
        case "pending":
        default:
            return {
                label: "На перевірці",
                className:
                    "border-warning-border bg-warning-soft text-warning",
            };
    }
};


// =====================================
// ЧАС ДО ЗАВЕРШЕННЯ
// =====================================

export const getListingRemainingTime = (
    listing
) => {
    if (
        listing?.status !== "approved" ||
        isListingExpired(listing)
    ) {
        return null;
    }

    const expiresAt =
        getListingDate(listing.expiresAt);

    if (!expiresAt) {
        return null;
    }

    const difference =
        expiresAt.getTime() - Date.now();

    if (difference <= 0) {
        return null;
    }

    const totalMinutes =
        Math.floor(difference / 60000);

    const days =
        Math.floor(totalMinutes / 1440);

    const hours =
        Math.floor(
            (totalMinutes % 1440) / 60
        );

    const minutes =
        totalMinutes % 60;

    if (days > 0) {
        return `${days} д. ${hours} год.`;
    }

    if (hours > 0) {
        return `${hours} год. ${minutes} хв.`;
    }

    if (minutes === 0) {
        return "Менше 1 хв.";
    }

    return `${minutes} хв.`;
};


// =====================================
// ГОЛОВНА ФОТОГРАФІЯ
// =====================================

export const getListingMainImage = (
    listing
) => {
    const images = Array.isArray(listing?.images)
        ? listing.images
        : [];

    for (const image of images) {

        const imageUrl =
            typeof image === "string"
                ? image
                : image?.imageUrl || image?.url;

        if (
            typeof imageUrl === "string" &&
            imageUrl.trim()
        ) {
            return imageUrl.trim();
        }
    }

    return null;
};


// =====================================
// МІСЦЕЗНАХОДЖЕННЯ
// =====================================

export const getListingLocation = (listing) => {

    const city =
        typeof listing?.city === "string"

            ? listing.city

            : listing?.city?.name ||
            listing?.city?.label ||
            listing?.city?.city ||
            "";

    return [
        city,
        listing?.street,
    ]
        .filter(Boolean)
        .join(", ");
};

export const getListingContacts = (listing) => {
    const contacts = [];

    const mainContact =
        listing.contactOriginal ||
        listing.contact;

    if (mainContact) {
        contacts.push({
            key: "main",
            label: "Основний",
            value: String(mainContact).trim(),
            type: "phone",
        });
    }

    const additional =
        listing.additionalContacts || {};

    const phoneContacts = [
        {
            key: "viber",
            label: "Viber",
        },
        {
            key: "whatsapp",
            label: "WhatsApp",
        },
    ];
    const telegramValue =
        typeof additional.telegram === "string"
            ? additional.telegram.trim()
            : "";

    const telegramIsPhone =
        telegramValue &&
        /^\+?[\d\s()-]{7,}$/.test(
            telegramValue
        );

    if (telegramValue && telegramIsPhone) {
        contacts.push({
            key: "telegram",
            label: "Telegram",
            value: telegramValue,
            type: "phone",
        });
    }
    phoneContacts.forEach(
        ({ key, label }) => {
            const value = additional[key];

            if (
                typeof value === "string" &&
                value.trim()
            ) {
                contacts.push({
                    key,
                    label,
                    value: value.trim(),
                    type: "phone",
                });
            }
        }
    );

    const groupedContacts = [];

    contacts.forEach((contact) => {
        const normalizedValue =
            contact.value.replace(/\D/g, "");

        if (!normalizedValue) {
            return;
        }

        const existing =
            groupedContacts.find(
                (item) =>
                    item.normalizedValue ===
                    normalizedValue
            );

        if (existing) {
            existing.labels.push(
                contact.label
            );
            return;
        }

        groupedContacts.push({
            key: contact.key,
            labels: [contact.label],
            value: contact.value,
            normalizedValue,
        });
    });

    const socialLinks = [];
    if (
        telegramValue &&
        !telegramIsPhone
    ) {
        socialLinks.push({
            key: "telegram",
            label: "Telegram",
            value: telegramValue,
        });
    }
    if (
        typeof additional.instagram ===
        "string" &&
        additional.instagram.trim()
    ) {
        socialLinks.push({
            key: "instagram",
            label: "Instagram",
            value: additional.instagram.trim(),
        });
    }

    if (
        typeof additional.facebook ===
        "string" &&
        additional.facebook.trim()
    ) {
        socialLinks.push({
            key: "facebook",
            label: "Facebook",
            value: additional.facebook.trim(),
        });
    }

    return {
        groupedContacts,
        socialLinks,
    };
};

export const getSafeUrl = (value, type) => {
    const rawValue =
        String(value || "").trim();

    if (!rawValue) {
        return "#";
    }

    if (
        rawValue.startsWith("https://") ||
        rawValue.startsWith("http://")
    ) {
        return rawValue;
    }

    if (type === "telegram") {
        // @username
        if (rawValue.startsWith("@")) {
            return `https://t.me/${rawValue.slice(1)}`;
        }

        // t.me/username
        if (
            /^(t\.me|telegram\.me)\//i.test(
                rawValue
            )
        ) {
            return `https://${rawValue}`;
        }

        return `https://t.me/${rawValue}`;
    }

    if (type === "instagram") {
        if (
            rawValue.startsWith("@")
        ) {
            return `https://instagram.com/${rawValue.slice(
                1
            )}`;
        }
    }

    return `https://${rawValue}`;
};