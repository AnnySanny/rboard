
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import FacebookVideo from "../video/FacebookVideo";


import Swal from "sweetalert2";

import {
    X,
    House,
    Trees,
    Ruler,
    Building2,
    Layers3,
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
    CheckCircle2,
    LoaderCircle,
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

import ListingImageGallery from "../../../listings/media/ListingImageGallery";
import ListingAuthor from "../../../listings/details/ListingAuthor";
import ListingAdditionalLinksDisplay from "../../../listings/details/ListingAdditionalLinksDisplay";
import RealEstateCard from "../cards/RealEstateCard";

const formatNumber = (value) =>
    new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(Number(value));

const toDate = (value) => {
    if (!value) return null;

    const date =
        value?.toDate?.() ||
        (value instanceof Date ? value : new Date(value));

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

const hasValue = (value) =>
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) > 0;

const getRemainingTime = (value, currentTime) => {
    const date = toDate(value);

    if (!date) return null;

    const minutes = Math.floor(
        (date.getTime() - currentTime) / 60000
    );

    if (minutes <= 0) return null;

    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);

    return `${days} д, ${hours} г, ${minutes % 60} хв`;
};



const getAdditionalContactValue = (additional, key) => {
    const value = additional?.[key];

    if (typeof value === "string") {
        return value.trim();
    }

    if (
        value &&
        typeof value === "object" &&
        value.enabled === true &&
        typeof value.value === "string"
    ) {
        return value.value.trim();
    }

    return "";
};

const getContacts = (listing) => {
    const phoneRows = [];
    const socialLinks = [];

    if (!listing) return { phoneRows, socialLinks };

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
                (link) =>
                    link.service === service &&
                    link.value === trimmed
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

        const second = listing.realEstate?.secondContact;

        if (
            second &&
            detectContactType(second) === CONTACT_TYPES.PHONE
        ) {
            addPhone(second, "secondary");
        }
    }

    const additional = listing.additionalContacts || {};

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

            if (value) addLink(value, service);
        }
    );

    return { phoneRows, socialLinks };
};

const getServiceIcon = (service) => {
    switch (service) {
        case "telegram":
            return <FaTelegramPlane size={15} />;
        case "viber":
            return <FaViber size={15} />;
        case "whatsapp":
            return <FaWhatsapp size={15} />;
        case "instagram":
            return <Instagram size={15} />;
        case "facebook":
            return <Facebook size={15} />;
        case "tiktok":
            return <FaTiktok size={15} />;
        case "email":
            return <Mail size={15} />;
        default:
            return <Phone size={15} />;
    }
};

const serviceLabels = {
    main: "Телефон",
    secondary: "Додатковий телефон",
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


function InfoItem({ icon: Icon, label, value }) {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    return (
        <div className="flex min-w-0 items-start gap-2.5 border-b border-border py-2.5">
            <Icon
                size={17}
                strokeWidth={1.7}
                className="mt-0.5 shrink-0 text-accent"
            />

            <div className="min-w-0">
                <p className="text-[11px] font-normal text-tertiary">
                    {label}
                </p>

                <p className="mt-0.5 break-words text-sm font-medium text-secondary">
                    {value}
                </p>
            </div>
        </div>
    );
}







function PartnerRelatedListings({
    listing,
    onSelectRelated,
}) {
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(false);

    const partnerUid =
        listing?.partnerUid ||
        listing?.author?.uid;

    useEffect(() => {
        if (!partnerUid || !listing?.id) {
            setRelated([]);
            setLoading(false);
            return;
        }

        let active = true;

        setLoading(true);
        setRelated([]);

        const loadRelated = async () => {
            try {
                const docs = await getCachedPartnerListingDocs(
                    partnerUid,
                    "real_estate"
                );

                if (!active) return;

                setRelated(
                    docs
                        .filter((doc) => doc.id !== listing.id)
                        .map((doc) => ({
                            id: doc.id,
                            ...doc.data(),
                        }))
                        .slice(0, 4)
                );

            } catch (error) {
                if (active) {
                    console.error(
                        "Помилка завантаження схожої нерухомості:",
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
    }, [partnerUid, listing?.id]);

    if (!loading && related.length === 0) {
        return null;
    }

    return (
        <section className="border-t border-border bg-muted/70 p-4 sm:p-7">
            <h3 className="mb-4 flex items-center gap-2 text-base font-black text-primary">
                <House size={19} className="text-accent" />
                Інші об'єкти цього партнера
            </h3>

            {loading ? (
                <div className="flex items-center gap-2 py-5 text-sm text-tertiary">
                    <LoaderCircle
                        size={18}
                        className="animate-spin"
                    />
                    Завантаження об'єктів...
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {related.map((item) => (
                        <RealEstateCard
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
export default function RealEstateDetailsModal({
    listing,
    onClose,
    onSelectRelated,
}) {
    const navigate = useNavigate();
    const modalRef = useRef(null);
    const { currentUser, status } = useCurrentUser();

    const authUnavailable =
        status !== "ready" &&
        status !== "guest";
    const [currentTime, setCurrentTime] = useState(Date.now());



    useEffect(() => {
        const interval = setInterval(
            () => setCurrentTime(Date.now()),
            60000
        );

        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!listing?.id) return;

        modalRef.current?.scrollTo({
            top: 0,
            behavior: "instant",
        });
    }, [listing?.id]);

    useEffect(() => {
        if (!listing) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";
        const handleKeyDown = (event) => {
            if (
                event.key === "Escape" &&
                !document.fullscreenElement
            ) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [listing, onClose]);

    useEffect(() => {
        if (!listing?.id || authUnavailable) return;

        const registerView = async () => {
            try {
                await registerListingView(listing.id);
            } catch (error) {
                console.error(
                    "Помилка реєстрації перегляду:",
                    error
                );
            }
        };

        registerView();
    }, [listing?.id, authUnavailable]);

    if (!listing) return null;

    const realEstate = listing.realEstate || {};
    const isLand = realEstate.propertyType === "land";
    const isCommercial = realEstate.propertyType === "commercial";
    const authorUid =
        listing.author?.uid ||
        listing.partnerUid ||
        null;

    const city =
        typeof listing.city === "string"
            ? listing.city
            : listing.city?.name || "";

    const location =
        [city, listing.street]
            .filter(Boolean)
            .join(", ") ||
        listing.location ||
        "Місце не вказано";

    const currencySymbols = {
        USD: "$",
        EUR: "€",
        UAH: "₴",
    };

    const price =
        realEstate.price !== null &&
            realEstate.price !== undefined &&
            realEstate.price !== "" &&
            Number.isFinite(Number(realEstate.price))
            ? `${formatNumber(realEstate.price)} ${currencySymbols[realEstate.currency] ||
            realEstate.currency ||
            ""
            }`
            : "Ціна не вказана";

    const priceSuffix =
        isLand &&
            realEstate.priceMode === "per_sotka"
            ? " / сотка"
            : "";

    const remainingTime = getRemainingTime(
        listing.expiresAt,
        currentTime
    );

    const { phoneRows, socialLinks } =
        getContacts(listing);

    const video = realEstate.video;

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
                className="listing-modal-scroll relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-elevated sm:max-h-[90vh] sm:rounded-3xl"
                onMouseDown={(event) =>
                    event.stopPropagation()
                }
                role="dialog"
                aria-modal="true"
                aria-labelledby="real-estate-modal-title"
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
                <header className="relative overflow-hidden border-b border-border bg-gradient-to-br from-blue-50 via-white to-purple-50 p-5 pr-14 dark:from-accent-soft/60 dark:via-surface dark:to-purple-950/30 sm:p-8 sm:pr-20">
                    <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-200/30 blur-3xl dark:bg-accent/10" />

                    <div className="relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-on-brand shadow-card dark:bg-accent/10 dark:text-blue-300 dark:ring-1 dark:ring-inset dark:ring-accent/40 dark:shadow-[0_0_10px_rgba(114,154,255,0.18)]">
                                {listing.type ||
                                    listing.category ||
                                    "Продаж"}
                            </span>

                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 dark:border-warning/40 dark:bg-warning/10 dark:text-warning dark:shadow-[0_0_10px_rgba(251,191,36,0.15)]">
                                <Handshake size={14} />
                                Партнер
                            </span>

                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tertiary">
                                <Clock3 size={15} />
                                {formatDate(listing.createdAt)}
                            </span>
                        </div>

                        <h2
                            id="real-estate-modal-title"
                            className="mt-4 break-words text-2xl font-black leading-tight text-primary sm:mt-5 sm:text-3xl"
                        >
                            {listing.title || "Об'єкт нерухомості"}
                        </h2>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-secondary sm:text-sm">
                            <span className="inline-flex items-start gap-1.5">
                                <MapPin
                                    size={17}
                                    className="shrink-0 text-accent"
                                />
                                {location}
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Eye
                                    size={17}
                                    className="text-accent"
                                />
                                Перегляди:{" "}
                                <b className="text-accent">
                                    {listing.views ?? 0}
                                </b>
                            </span>

                            {remainingTime && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock3
                                        size={17}
                                        className="text-accent"
                                    />
                                    Активне ще:{" "}
                                    <b className="text-accent">
                                        {remainingTime}
                                    </b>
                                </span>
                            )}
                        </div>
                    </div>
                </header>

                {/* Основна частина */}
                    <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8">

                        {/* Ліва колонка */}
                        <section className="min-w-0">
                            {/* Ціна */}

                            <div className="border-b border-border pb-4">
                                <p className="text-xs font-medium text-tertiary">
                                    Вартість об'єкта
                                </p>

                                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                                    <div className="flex flex-wrap items-baseline gap-1.5">
                                        <span className="break-words text-2xl font-extrabold tracking-tight text-primary sm:text-[28px]">
                                            {price}
                                        </span>

                                        {priceSuffix && (
                                            <span className="text-xs font-medium text-tertiary">
                                                {priceSuffix}
                                            </span>
                                        )}
                                    </div>

                                    {realEstate.negotiable === true && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success">
                                            <CheckCircle2 size={13} />
                                            Можливий торг
                                        </span>
                                    )}
                                </div>
                            </div>


                            {/* Характеристики */}

                            {/* Характеристики нерухомості */}
                            <div className="mt-5">
                                <h3 className="mb-2 text-sm font-semibold text-primary">
                                    Характеристики нерухомості
                                </h3>

                                <div className="grid grid-cols-1 gap-x-5 sm:grid-cols-2">
                                    <InfoItem
                                        icon={
                                            isLand
                                                ? Trees
                                                : isCommercial
                                                    ? Building2
                                                    : House
                                        }
                                        label="Тип об'єкта"
                                        value={
                                            isLand
                                                ? "Земельна ділянка"
                                                : isCommercial
                                                    ? "Комерція"
                                                    : "Будинок"
                                        }
                                    />

                                    {!isLand && hasValue(realEstate.buildingArea) && (
                                        <InfoItem
                                            icon={Ruler}
                                            label={
                                                isCommercial
                                                    ? "Площа приміщення"
                                                    : "Площа будинку"
                                            }
                                            value={`${formatNumber(realEstate.buildingArea)} м²`}
                                        />
                                    )}

                                    {hasValue(realEstate.landArea) && (
                                        <InfoItem
                                            icon={Trees}
                                            label="Площа ділянки"
                                            value={`${formatNumber(realEstate.landArea)} сот.`}
                                        />
                                    )}

                                    {!isLand && hasValue(realEstate.floors) && (
                                        <InfoItem
                                            icon={Layers3}
                                            label="Поверхи"
                                            value={`${formatNumber(realEstate.floors)} пов.`}
                                        />
                                    )}
                                </div>
                            </div>
                            {/* Та сама галерея, що в стандартній модалці */}
                            <ListingImageGallery
                                images={listing.images || []}
                            />

                            {/* Відеоогляд */}
                            <FacebookVideo
                                video={video}
                                listingId={listing.id}
                            />

                            {/* Опис, якщо є */}
                            {(listing.comment || listing.description) && (
                                <div className="mt-6">
                                    <h3 className="text-base font-black text-primary">
                                        Опис об'єкта
                                    </h3>

                                    <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-secondary">
                                        {listing.comment || listing.description}
                                    </p>
                                </div>
                            )}


                        </section>

                        {/* Права колонка: контакти та чат */}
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
                                                                {row.services.map(
                                                                    (service) => (
                                                                        <span
                                                                            key={service}
                                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1.5 text-[11px] font-bold text-secondary dark:bg-muted"
                                                                        >
                                                                            <span className="text-accent">
                                                                                {getServiceIcon(service)}
                                                                            </span>

                                                                            {serviceLabels[service]}
                                                                        </span>
                                                                    )
                                                                )}
                                                            </div>

                                                            <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
                                                                <span className="min-w-0 flex-1 break-all text-sm font-bold text-primary">
                                                                    {row.value}
                                                                </span>

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleCopyContact(
                                                                            row.value
                                                                        )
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
                                                    {socialLinks.map(
                                                        (contact, index) => {
                                                            const href =
                                                                contact.href ||
                                                                (contact.service === "email"
                                                                    ? `mailto:${contact.value}`
                                                                    : contact.value.startsWith("http")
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
                                                                    rel={
                                                                        contact.service === "email"
                                                                            ? undefined
                                                                            : "noopener noreferrer"
                                                                    }
                                                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition hover:opacity-80 ${serviceStyles[contact.service] ||
                                                                        "border-border bg-surface text-secondary"
                                                                        }`}
                                                                >
                                                                    {getServiceIcon(
                                                                        contact.service
                                                                    )}

                                                                    {serviceLabels[
                                                                        contact.service
                                                                    ] || contact.service}
                                                                </a>
                                                            );
                                                        }
                                                    )}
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

                                {authorUid &&
                                    currentUser?.uid !== authorUid && (
                                        <button
                                            type="button"
                                            onClick={handleOpenChat}
                                            disabled={authUnavailable}
                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3.5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover disabled:opacity-60"
                                        >
                                            <MessageCircle size={18} />
                                            Написати автору
                                        </button>
                                    )}
                            </div>
                        </aside>
                    </div>

                {/* Схожі об'єкти саме цього партнера */}
                <PartnerRelatedListings
                    listing={listing}
                    onSelectRelated={onSelectRelated}
                />
            </article>
        </div>
    );
}
