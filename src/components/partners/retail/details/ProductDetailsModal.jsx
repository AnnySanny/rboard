import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
    X,
    ShoppingBag,
    Package,
    MapPin,
    Eye,
    Clock3,
    Handshake,
    MessageCircle,
    Phone,
    Copy,
    Mail,
    Facebook,
    Instagram,
    Truck,
    Store,
    CheckCircle2,
    ListChecks,
    FileText,
    Tag,
    Wallet,
    LoaderCircle,
    ChevronDown,
    ChevronUp,
    ExternalLink,
} from "lucide-react";

import {
    FaTelegramPlane,
    FaViber,
    FaWhatsapp,
    FaTiktok,
} from "react-icons/fa";
import {
    getCachedPartnerListingDocs,
} from "../../../../utils/cache/listingDetailsCache";
import { useCurrentUser } from "../../../../context/CurrentUserContext";

import {
    CONTACT_TYPES,
    detectContactType,
    getContactHref,
} from "../../../../utils/listings/contactUtils";

import { registerListingView } from "../../../../utils/listings/listingViews";
import { mapListingDocument } from "../../../../utils/listings/listingMapper";

import ListingAuthor from "../../../listings/details/ListingAuthor";
import ListingAdditionalLinksDisplay from "../../../listings/details/ListingAdditionalLinksDisplay";

import ListingImageGallery from "../../../listings/media/ListingImageGallery";

import ProductCard, {
    getProductPricing,
} from "../cards/ProductCard";

const numberFormatter = new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: 2,
});

const formatPrice = (cents) =>
    Number.isSafeInteger(cents) && cents > 0
        ? `${numberFormatter.format(cents / 100)} грн`
        : "Ціна не вказана";

const toDate = (value) => {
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

const formatDate = (value) => {
    const date = toDate(value);

    if (!date) return "Не вказано";

    return date.toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getRemainingTime = (value, currentTime) => {
    const date = toDate(value);

    if (!date) return null;

    const minutes = Math.floor(
        (date.getTime() - currentTime) / 60000
    );

    if (minutes <= 0) return null;

    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);

    return {
        days,
        hours,
        minutes: minutes % 60,
    };
};

const deliveryOptions = [
    {
        key: "pickup",
        label: "Самовивіз",
        Icon: Store,
    },
    {
        key: "localDelivery",
        label: "Доставка по району",
        Icon: MapPin,
    },
    {
        key: "ukraineDelivery",
        label: "Доставка по Україні",
        Icon: Truck,
    },
    {
        key: "novaPoshta",
        label: "Нова пошта",
        Icon: Package,
    },
    {
        key: "ukrposhta",
        label: "Укрпошта",
        Icon: Mail,
    },
];

// Контактна інформація

const serviceLabels = {
    main: "Телефон",
    telegram: "Telegram",
    viber: "Viber",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    facebook: "Facebook",
    tiktok: "TikTok",
    email: "Email",
};

const serviceStyles = {
    telegram: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300",

    viber: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/25 dark:bg-violet-400/10 dark:text-violet-400",

    whatsapp: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-400",

    instagram: "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-400/25 dark:bg-pink-400/10 dark:text-pink-400",

    facebook: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400/25 dark:bg-blue-400/10 dark:text-blue-400",

    tiktok: "border-border-strong bg-muted text-primary",

    email: "border-border bg-surface text-secondary",
};

const serviceIcons = {
    main: Phone,
    telegram: FaTelegramPlane,
    viber: FaViber,
    whatsapp: FaWhatsapp,
    instagram: Instagram,
    facebook: Facebook,
    tiktok: FaTiktok,
    email: Mail,
};

const getServiceIcon = (service) => {
    const Icon = serviceIcons[service] || Phone;

    return <Icon size={15} />;
};

const getAdditionalContactValue = (additional, key) => {
    const value = additional?.[key];

    if (typeof value === "string") {
        return value.trim();
    }

    if (
        value?.enabled === true &&
        typeof value.value === "string"
    ) {
        return value.value.trim();
    }

    return "";
};

const getContacts = (listing) => {
    const phoneRows = [];
    const socialLinks = [];

    const addPhone = (value, service) => {
        const trimmed = String(value || "").trim();

        const normalized = trimmed.replace(/\D/g, "");

        if (!normalized) return;

        const existing = phoneRows.find(
            (row) => row.normalized === normalized
        );

        if (existing) {
            if (!existing.services.includes(service)) {
                existing.services.push(service);
            }

            return;
        }

        phoneRows.push({
            normalized,
            value: trimmed,
            services: [service],
        });
    };

    const addLink = (value, service) => {
        const trimmed = String(value || "").trim();

        if (!trimmed) return;

        if (
            socialLinks.some(
                (item) =>
                    item.service === service &&
                    item.value === trimmed
            )
        ) {
            return;
        }

        socialLinks.push({
            service,
            value: trimmed,
            href: getContactHref(trimmed),
        });
    };

    if (listing.hidePhone !== true) {
        const main =
            listing.contactOriginal ||
            listing.contact ||
            "";

        if (main) {
            const type = detectContactType(main);

            switch (type) {
                case CONTACT_TYPES.PHONE:
                    addPhone(main, "main");
                    break;

                case CONTACT_TYPES.EMAIL:
                    addLink(main, "email");
                    break;

                case CONTACT_TYPES.TELEGRAM:
                    addLink(main, "telegram");
                    break;

                case CONTACT_TYPES.VIBER:
                    addLink(main, "viber");
                    break;

                case CONTACT_TYPES.WHATSAPP:
                    addLink(main, "whatsapp");
                    break;

                case CONTACT_TYPES.INSTAGRAM:
                    addLink(main, "instagram");
                    break;

                case CONTACT_TYPES.FACEBOOK:
                    addLink(main, "facebook");
                    break;

                default:
                    break;
            }
        }
    }

    const additional =
        listing.additionalContacts || {};

    const telegram = getAdditionalContactValue(
        additional,
        "telegram"
    );

    if (telegram) {
        if (
            detectContactType(telegram) ===
            CONTACT_TYPES.PHONE
        ) {
            addPhone(telegram, "telegram");
        } else {
            addLink(telegram, "telegram");
        }
    }

    const viber = getAdditionalContactValue(
        additional,
        "viber"
    );

    const whatsapp = getAdditionalContactValue(
        additional,
        "whatsapp"
    );

    if (viber) addPhone(viber, "viber");
    if (whatsapp) addPhone(whatsapp, "whatsapp");

    ["instagram", "facebook", "tiktok"].forEach(
        (service) => {
            const value = getAdditionalContactValue(
                additional,
                service
            );

            if (value) {
                addLink(value, service);
            }
        }
    );

    return { phoneRows, socialLinks };
};

// Заголовок секції

function SectionTitle({ icon: Icon, children }) {
    return (
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-primary">

            <Icon
                size={19}
                strokeWidth={1.8}
                className="shrink-0 text-accent"
            />

            {children}

        </h3>
    );
}

// Блок контактів

function ProductContactPanel({
    listing,
    currentUser,
    authorUid,
    onOpenChat,
    authUnavailable,
}) {
    const { phoneRows, socialLinks } =
        getContacts(listing);
    const orderUrl = (() => {
        try {
            const url = new URL(
                listing.product?.orderUrl || ""
            );

            return ["https:", "http:"].includes(url.protocol) &&
                url.hostname &&
                !url.username &&
                !url.password
                ? url.href
                : null;

        } catch {
            return null;
        }
    })();
    const handleCopyContact = async (value) => {
        try {
            await navigator.clipboard.writeText(value);

            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Контакт скопійовано",
                showConfirmButton: false,
                timer: 1600,
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

        } catch (error) {
            console.error(
                "Помилка копіювання контакту:",
                error
            );
        }
    };

    return (
        <aside className="h-fit min-w-0 rounded-2xl border border-border bg-muted p-4 sm:p-5">

            <h3 className="text-base font-black text-primary">
                Контактна інформація
            </h3>

            <div className="mt-5 space-y-5">

                <ListingAuthor listing={listing} />

                {phoneRows.length === 0 &&
                    socialLinks.length === 0 ? (

                    <p className="text-xs font-semibold text-secondary">
                        Контакти не вказано
                    </p>

                ) : (

                    <div className="space-y-4">

                        {phoneRows.length > 0 && (
                            <div>

                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-tertiary">
                                    Телефон та месенджери
                                </p>

                                <div className="space-y-2">

                                    {phoneRows.map((row) => (
                                        <div
                                            key={row.normalized}
                                            className="rounded-xl border border-border bg-surface p-2.5"
                                        >

                                            <div className="flex flex-wrap gap-1.5">

                                                {row.services.map((service) => (
                                                    <span
                                                        key={service}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-[11px] font-bold text-secondary dark:bg-muted"
                                                    >

                                                        <span className="text-accent">
                                                            {getServiceIcon(service)}
                                                        </span>

                                                        {serviceLabels[service]}

                                                    </span>
                                                ))}

                                            </div>

                                            <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">

                                                <span className="min-w-0 flex-1 break-all text-sm font-bold text-primary">
                                                    {row.value}
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopyContact(row.value)
                                                    }
                                                    aria-label="Скопіювати номер"
                                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-accent transition hover:bg-accent-soft"
                                                >
                                                    <Copy size={15} />
                                                </button>

                                            </div>

                                        </div>
                                    ))}

                                </div>

                            </div>
                        )}

                        {socialLinks.length > 0 && (
                            <div className="border-t border-border pt-3">

                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-tertiary">
                                    Інші способи зв'язку
                                </p>

                                <div className="flex flex-wrap gap-1.5">

                                    {socialLinks.map((contact, index) => {
                                        const href =
                                            contact.href ||
                                            (contact.service === "email"
                                                ? `mailto:${contact.value}`
                                                : /^https?:\/\//i.test(contact.value)
                                                    ? contact.value
                                                    : null);

                                        if (!href) return null;

                                        return (
                                            <a
                                                key={`${contact.service}-${index}`}
                                                href={href}
                                                target={
                                                    contact.service === "email"
                                                        ? undefined
                                                        : "_blank"
                                                }
                                                rel="noopener noreferrer"
                                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition hover:opacity-80 ${serviceStyles[contact.service] ||
                                                    "border-border bg-surface text-secondary"
                                                    }`}
                                            >

                                                {getServiceIcon(contact.service)}

                                                {serviceLabels[contact.service]}

                                            </a>
                                        );
                                    })}

                                </div>

                            </div>
                        )}

                    </div>
                )}

                {Array.isArray(listing.additionalLinks) &&
                    listing.additionalLinks.length > 0 && (

                        <div className="border-t border-border pt-4">

                            <ListingAdditionalLinksDisplay
                                links={listing.additionalLinks}
                            />

                        </div>
                    )}

                {/* Кнопки зв'язку та замовлення */}

                <div className="space-y-2">

                    {authorUid &&
                        currentUser?.uid !== authorUid && (

                            <button
                                type="button"
                                onClick={onOpenChat}
                                disabled={authUnavailable}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3.5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover disabled:opacity-60"
                            >

                                <MessageCircle size={18} />

                                Написати автору

                            </button>
                        )}

                    {orderUrl && (
                        <>

                            <a
                                href={orderUrl}
                                target="_blank"
                                rel="noopener noreferrer nofollow sponsored"
                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent-border bg-surface px-4 py-3.5 text-sm font-bold text-accent transition hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
                            >
                                Замовити

                                <ExternalLink size={14} />

                            </a>

                            <p className="text-center text-[11px] leading-4 text-tertiary">

                                Перехід на сторінку продавця

                            </p>

                        </>
                    )}

                </div>

            </div>

        </aside>
    );
}

// Інші товари партнера

function PartnerRelatedProducts({
    listing,
    onSelectRelated,
}) {
    const partnerUid =
        listing.partnerUid ||
        listing.author?.uid;

    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        setRelated([]);

        if (!partnerUid) {
            setLoading(false);
            return;
        }

        setLoading(true);

        const loadRelated = async () => {
            try {
                const docs = await getCachedPartnerListingDocs(
                    partnerUid,
                    "retail"
                );

                if (!active) return;

                setRelated(
                    docs
                        .map(mapListingDocument)
                        .filter(
                            (item) =>
                                item.listingKind === "partner"
                        )
                );

            } catch (error) {
                if (active) {
                    console.error(
                        "Помилка завантаження товарів партнера:",
                        error
                    );

                    setRelated([]);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadRelated();

        return () => {
            active = false;
        };
    }, [partnerUid]);

    const visibleRelated = related
        .filter(
            (item) =>
                item.id !== listing.id &&
                item.partnerUid === partnerUid &&
                item.expiresAt?.getTime() > Date.now()
        )
        .slice(0, 4);

    if (!loading && visibleRelated.length === 0) {
        return null;
    }

    return (
        <section className="border-t border-border bg-muted/70 p-4 sm:p-7">

            <SectionTitle icon={ShoppingBag}>
                Інші товари цього партнера
            </SectionTitle>

            {loading ? (

                <div className="flex items-center gap-2 py-5 text-sm text-tertiary">

                    <LoaderCircle
                        size={18}
                        className="animate-spin text-accent"
                    />

                    Завантаження товарів...

                </div>

            ) : (

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                    {visibleRelated.map((item) => (
                        <ProductCard
                            key={item.id}
                            listing={item}
                            onClick={
                                onSelectRelated
                                    ? () => onSelectRelated(item)
                                    : undefined
                            }
                        />
                    ))}

                </div>
            )}

        </section>
    );
}

// Основне модальне вікно

export default function ProductDetailsModal({
    listing,
    onClose,
    onSelectRelated,
}) {

    const [activeDetailsTab, setActiveDetailsTab] =
        useState("characteristics");

    const [showFullDescription, setShowFullDescription] =
        useState(false);

    const navigate = useNavigate();

    const modalRef = useRef(null);
    useEffect(() => {

        setShowFullDescription(false);
        setActiveDetailsTab("characteristics");
    }, [listing?.id]);


    const { currentUser, status } = useCurrentUser();

    const authUnavailable =
        status !== "ready" &&
        status !== "guest";

    const [currentTime, setCurrentTime] =
        useState(Date.now());



    useEffect(() => {
        if (!listing?.id) return;

        setCurrentTime(Date.now());

        const interval = setInterval(
            () => setCurrentTime(Date.now()),
            60000
        );

        return () => clearInterval(interval);

    }, [listing?.id]);

    // Прокручуємо модалку догори при зміні товару

    useEffect(() => {
        if (!listing?.id) return;

        modalRef.current?.scrollTo({
            top: 0,
            behavior: "auto",
        });

    }, [listing?.id]);

    // Блокуємо прокручування основної сторінки

    useEffect(() => {
        if (!listing?.id) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose?.();
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [listing?.id, onClose]);

    // Реєстрація переглядів

    useEffect(() => {
        if (!listing?.id) return;

        registerListingView(listing.id).catch(
            (error) => {
                console.error(
                    "Помилка реєстрації перегляду:",
                    error
                );
            }
        );

    }, [listing?.id]);

    if (!listing) return null;

    const product = listing.product || {};

    const {
        retailPriceCents,
        discountPercent,
        hasDiscount,
        finalPriceCents,
        wholesalePriceCents,
    } = getProductPricing(listing);

    const authorUid =
        listing.partnerUid ||
        listing.author?.uid ||
        null;

    const city =
        typeof listing.city === "string"
            ? listing.city
            : listing.city?.name || "";

    const location =
        city ||
        listing.location ||
        "Місце не вказано";

    const remainingTime = getRemainingTime(
        listing.expiresAt,
        currentTime
    );

    const condition =
        product.condition === "new"
            ? "Новий"
            : product.condition === "used"
                ? "Вживаний"
                : null;

    const attributes = Array.isArray(product.attributes)
        ? product.attributes.filter(
            (item) =>
                typeof item?.name === "string" &&
                item.name.trim() &&
                typeof item?.value === "string" &&
                item.value.trim()
        )
        : [];

    const characteristics = [
        {
            name: "Категорія",
            value: product.categoryName,
        },

        ...(condition
            ? [{
                name: "Стан товару",
                value: condition,
            }]
            : []),

        ...attributes,
    ].filter((item) => item.value);

    const availableDelivery = deliveryOptions.filter(
        (option) =>
            product.delivery?.[option.key] === true
    );

    const description =
        listing.comment ||
        listing.description ||
        "";
    const detailsTabs = [
        {
            key: "characteristics",
            label: "Характеристики",
            Icon: ListChecks,
        },
        {
            key: "description",
            label: "Опис",
            Icon: FileText,
        },
        {
            key: "delivery",
            label: "Доставка",
            Icon: Truck,
        },
    ];

    const shortDescription = description
        .split("\n")
        .slice(0, 4)
        .join("\n")
        .slice(0, 300)
        .trimEnd();

    const isLongDescription =
        shortDescription.length < description.trimEnd().length;
    const handleOpenChat = async () => {
        if (authUnavailable) return;

        if (!currentUser) {
            await Swal.fire({
                icon: "info",
                title: "Потрібна авторизація",
                text: "Щоб написати автору, увійдіть у свій обліковий запис RBoard.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        if (!authorUid || !listing.id) return;

        if (currentUser.uid === authorUid) {
            await Swal.fire({
                icon: "info",
                title: "Це ваше оголошення",
                text: "Ви не можете написати самому собі.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        const params = new URLSearchParams({
            to: authorUid,
            listing: listing.id,
        });

        navigate(`/user/chats?${params.toString()}`);
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-overlay/60 p-2 backdrop-blur-sm sm:p-4"
            onMouseDown={onClose}
            role="presentation"
        >

            <article
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-modal-title"
                onMouseDown={(event) =>
                    event.stopPropagation()
                }
                className="listing-modal-scroll relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-elevated [scrollbar-gutter:stable] sm:max-h-[90vh] sm:rounded-3xl"
            >

                {/* Кнопка закриття */}

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Закрити вікно"
                    className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/90 text-tertiary shadow-card transition hover:bg-danger-soft hover:text-danger sm:right-4 sm:top-4 sm:h-10 sm:w-10"
                >

                    <X size={19} />

                </button>

                {/* Шапка */}

                <header className="relative overflow-hidden border-b border-border bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6 pr-16 dark:from-accent-soft/60 dark:via-surface dark:to-purple-950/30 sm:p-8 sm:pr-20">

                    <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-200/30 blur-3xl dark:bg-accent/10" />

                    <div className="relative z-10">

                        <div className="flex flex-wrap items-center gap-2">

                            <span className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-on-brand shadow-card dark:bg-accent/10 dark:text-blue-300 dark:ring-1 dark:ring-inset dark:ring-accent/40 dark:shadow-[0_0_10px_rgba(114,154,255,0.18)]">
                                {listing.type || listing.category || "Продаж"}
                            </span>

                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:border-warning/40 dark:bg-warning/10 dark:text-warning dark:shadow-[0_0_10px_rgba(251,191,36,0.15)]">

                                <Handshake size={14} />

                                Партнер

                            </span>

                            {hasDiscount && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 dark:border-danger/40 dark:bg-danger/10 dark:text-danger dark:shadow-[0_0_10px_rgba(248,113,113,0.15)]">

                                    <Tag size={14} />

                                    Акція

                                </span>
                            )}

                            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-tertiary">

                                <Clock3 size={16} />

                                {formatDate(listing.createdAt)}

                            </span>

                        </div>

                        <h2
                            id="product-modal-title"
                            className="mt-5 max-w-full break-words text-2xl font-black leading-tight text-primary sm:text-4xl"
                        >

                            {listing.title || "Товар"}

                        </h2>

                        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-secondary">

                            {/* Місцезнаходження */}

                            <div className="flex items-start gap-2">

                                <svg
                                    className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                    aria-hidden="true"
                                >
                                    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" />
                                </svg>

                                <span>
                                    Місце: {location}
                                </span>

                            </div>

                            {/* Перегляди */}

                            <div className="flex items-center gap-2">

                                <Eye
                                    size={20}
                                    className="shrink-0 text-accent"
                                />

                                <span>
                                    Кількість переглядів:{" "}

                                    <span className="font-bold text-accent">
                                        {listing.views ?? 0}
                                    </span>
                                </span>

                            </div>

                            {/* Термін активності */}

                            {remainingTime && (
                                <div className="flex items-center gap-2">

                                    <Clock3
                                        size={20}
                                        className="shrink-0 text-accent"
                                    />

                                    <div className="flex flex-col gap-1 sm:block">

                                        <span className="block sm:inline">
                                            Оголошення активно ще:{" "}
                                        </span>

                                        <span className="block whitespace-nowrap sm:inline">

                                            <span className="font-bold text-accent">
                                                {remainingTime.days}
                                            </span>

                                            {" "}д,{" "}

                                            <span className="font-bold text-accent">
                                                {remainingTime.hours}
                                            </span>

                                            {" "}г,{" "}

                                            <span className="font-bold text-accent">
                                                {remainingTime.minutes}
                                            </span>

                                            {" "}хв.

                                        </span>

                                    </div>

                                </div>
                            )}

                        </div>

                    </div>

                </header>

                {/* Основна частина */}

                <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8">

                    <section className="min-w-0 space-y-6">


                        {/* Вартість товару */}

                        <section className="rounded-xl border border-border bg-muted/70 px-3.5 py-3 sm:px-4">

                            <div className="flex items-center gap-1.5 text-xs font-medium text-tertiary">

                                <Wallet
                                    size={15}
                                    strokeWidth={1.8}
                                    className="text-accent"
                                />

                                Вартість товару

                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">

                                <span className={`break-words text-2xl font-black tracking-tight sm:text-[26px] ${hasDiscount
                                    ? "text-accent"
                                    : "text-blue-700 dark:text-accent"
                                    }`}
                                >

                                    {formatPrice(finalPriceCents)}

                                </span>

                                {hasDiscount && (
                                    <>
                                        <span className="text-xs font-medium text-tertiary line-through sm:text-sm">

                                            {formatPrice(retailPriceCents)}

                                        </span>

                                        <span className="rounded-md bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-600 dark:bg-danger/10 dark:text-danger dark:ring-1 dark:ring-inset dark:ring-danger/30">

                                            -{discountPercent}%

                                        </span>

                                        <span className="text-[11px] font-medium text-success sm:ml-auto">

                                            Економія: {formatPrice(
                                                retailPriceCents - finalPriceCents
                                            )}

                                        </span>
                                    </>
                                )}

                            </div>

                            {wholesalePriceCents !== null && (
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2">

                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tertiary">

                                        <Package
                                            size={15}
                                            strokeWidth={1.8}
                                            className="text-accent"
                                        />

                                        Оптова ціна

                                    </span>

                                    <span className="text-base font-bold text-blue-700 dark:text-accent">

                                        {formatPrice(wholesalePriceCents)}

                                    </span>

                                </div>
                            )}

                        </section>
                        {/* Велика галерея фотографій */}

                        <ListingImageGallery
                            key={listing.id}
                            images={listing.images || []}
                            showPhotoItem={false}
                        />



                        {/* Детальна інформація про товар */}

                        <section className="min-w-0 border-t border-border pt-3">

                            {/* Навігація між вкладками */}

                            <div className="flex border-b border-border">

                                {detailsTabs.map(({ key, label, Icon }) => (
                                    <button
                                        key={key}
                                        type="button"
                                        aria-pressed={activeDetailsTab === key}
                                        onClick={() => setActiveDetailsTab(key)}
                                        className={`relative flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1.5 py-3 text-[11px] transition sm:gap-2 sm:px-3 sm:text-sm
${activeDetailsTab === key
                                                ? "font-semibold text-accent"
                                                : "font-medium text-tertiary hover:bg-muted hover:text-accent"
                                            }`}
                                    >

                                        <Icon
                                            size={16}
                                            strokeWidth={1.8}
                                            className="hidden shrink-0 min-[400px]:block"
                                        />

                                        <span className="truncate">
                                            {label}
                                        </span>

                                        {activeDetailsTab === key && (
                                            <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-t-full bg-accent" />
                                        )}

                                    </button>
                                ))}

                            </div>

                            {/* Вміст активної вкладки */}

                            <div className="min-h-[200px] min-w-0 pt-4 sm:min-h-[220px]">

                                {/* Характеристики */}

                                {activeDetailsTab === "characteristics" && (
                                    <div>

                                        {characteristics.length > 0 ? (

                                            <dl className="divide-y divide-border">

                                                {characteristics.map((item, index) => (
                                                    <div
                                                        key={`${item.name}-${index}`}
                                                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                                                    >

                                                        <dt className="min-w-0 break-words text-xs font-normal text-tertiary sm:text-sm">
                                                            {item.name}
                                                        </dt>

                                                        <dd className="min-w-0 break-words text-right text-xs font-medium text-secondary sm:text-sm">
                                                            {item.value}
                                                        </dd>

                                                    </div>
                                                ))}

                                            </dl>

                                        ) : (

                                            <p className="py-3 text-sm text-tertiary">
                                                Характеристики не вказано.
                                            </p>

                                        )}

                                    </div>
                                )}

                                {/* Опис товару */}

                                {activeDetailsTab === "description" && (
                                    <div>

                                        {description ? (
                                            <>

                                                <p className="whitespace-pre-line break-words text-sm leading-6 text-secondary">

                                                    {showFullDescription || !isLongDescription
                                                        ? description
                                                        : `${shortDescription}...`
                                                    }

                                                </p>

                                                {isLongDescription && (
                                                    <button
                                                        type="button"
                                                        aria-expanded={showFullDescription}
                                                        onClick={() =>
                                                            setShowFullDescription(
                                                                (previous) => !previous
                                                            )
                                                        }
                                                        className="mt-3 inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-accent transition hover:text-accent/80 sm:text-sm"
                                                    >

                                                        {showFullDescription ? (
                                                            <>
                                                                Згорнути опис
                                                                <ChevronUp size={15} />
                                                            </>
                                                        ) : (
                                                            <>
                                                                Читати повністю
                                                                <ChevronDown size={15} />
                                                            </>
                                                        )}

                                                    </button>
                                                )}

                                            </>
                                        ) : (
                                            <p className="py-3 text-sm text-tertiary">

                                                Опис товару не вказано.

                                            </p>
                                        )}

                                    </div>
                                )}

                                {/* Отримання та доставка */}

                                {activeDetailsTab === "delivery" && (
                                    <div>

                                        {availableDelivery.length > 0 ? (
                                            <div className="divide-y divide-border">

                                                {availableDelivery.map(
                                                    ({ key, label, Icon }) => (
                                                        <div
                                                            key={key}
                                                            className="flex min-w-0 items-center gap-2.5 py-2.5 first:pt-0 last:pb-0"
                                                        >

                                                            <Icon
                                                                size={19}
                                                                strokeWidth={1.7}
                                                                className="shrink-0 text-accent"
                                                            />

                                                            <span className="min-w-0 flex-1 break-words text-sm font-medium text-secondary">

                                                                {label}

                                                            </span>

                                                            <CheckCircle2
                                                                size={16}
                                                                strokeWidth={1.7}
                                                                className="shrink-0 text-success"
                                                            />

                                                        </div>
                                                    )
                                                )}

                                            </div>
                                        ) : (
                                            <p className="py-2 text-sm leading-6 text-tertiary">

                                                Уточнюйте способи отримання товару
                                                безпосередньо у продавця.

                                            </p>
                                        )}

                                    </div>
                                )}

                            </div>

                        </section>

                    </section>

                    {/* Контактна інформація */}

                    <ProductContactPanel
                        listing={listing}
                        currentUser={currentUser}
                        authorUid={authorUid}
                        onOpenChat={handleOpenChat}
                        authUnavailable={authUnavailable}
                    />

                </div>

                {/* Інші товари цього партнера */}

                <PartnerRelatedProducts
                    key={authorUid || listing.id}
                    listing={listing}
                    onSelectRelated={onSelectRelated}
                />

            </article>

        </div>
    );
}