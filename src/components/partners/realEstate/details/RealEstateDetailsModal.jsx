
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { useContest } from "../../../../context/ContestContext";
import FacebookVideo from "../video/FacebookVideo";
import {
    collection,
    getDocs,
    limit,
    orderBy,
    query,
    Timestamp,
    where,
} from "firebase/firestore";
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

import { auth, db } from "../../../../firebase";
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
    telegram: "border-sky-200 bg-sky-50 text-sky-700",
    viber: "border-violet-200 bg-violet-50 text-violet-700",
    whatsapp: "border-emerald-200 bg-emerald-50 text-emerald-700",
    instagram: "border-pink-200 bg-pink-50 text-pink-700",
    facebook: "border-blue-200 bg-blue-50 text-blue-700",
    tiktok: "border-slate-300 bg-slate-100 text-slate-900",
    email: "border-slate-200 bg-white text-slate-700",
};


function InfoItem({ icon: Icon, label, value }) {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    return (
        <div className="flex min-w-0 items-start gap-2.5 border-b border-slate-100 py-2.5">
            <Icon
                size={17}
                strokeWidth={1.7}
                className="mt-0.5 shrink-0 text-blue-500"
            />

            <div className="min-w-0">
                <p className="text-[11px] font-normal text-slate-500">
                    {label}
                </p>

                <p className="mt-0.5 break-words text-sm font-medium text-slate-700">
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
            return;
        }

        let active = true;
        setLoading(true);
        setRelated([]);

        const loadRelated = async () => {
            try {
                const snapshot = await getDocs(
                    query(
                        collection(db, "listings"),
                        where("partnerUid", "==", partnerUid),
                        where("partnerType", "==", "real_estate"),
                        where("status", "==", "approved"),
                        where(
                            "expiresAt",
                            ">",
                            Timestamp.now()
                        ),
                        orderBy("expiresAt", "asc"),
                        limit(5)
                    )
                );

                if (!active) return;

                setRelated(
                    snapshot.docs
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
                if (active) setLoading(false);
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
        <section className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-7">
            <h3 className="mb-4 flex items-center gap-2 text-base font-black text-slate-950">
                <House size={19} className="text-blue-600" />
                Інші об'єкти цього партнера
            </h3>

            {loading ? (
                <div className="flex items-center gap-2 py-5 text-sm text-slate-500">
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
const EstateRadar = ({
    children,
    available,
    onCollect,
    disabled,
    modalRef,
}) => {
    const [active, setActive] = useState(false);
    const [scan, setScan] = useState(null);
    const [revealed, setRevealed] = useState(false);

    const [target] = useState(() => ({
        x: 0.18 + Math.random() * 0.64,
        y: 0.15 + Math.random() * 0.65,
    }));

    const scanAt = (element, x, y) => {
        if (disabled || revealed || !active) return;

        const rect = element.getBoundingClientRect();

        const px = Math.max(0, Math.min(1, x));
        const py = Math.max(0, Math.min(1, y));

        const distance = Math.hypot(
            (px - target.x) * rect.width,
            (py - target.y) * rect.height
        );

        const signal = Math.max(
            1,
            Math.min(
                99,
                Math.round(
                    100 * (
                        1 - distance /
                        Math.hypot(rect.width, rect.height)
                    )
                )
            )
        );

        setScan({
            x: px,
            y: py,
            distance,
            signal,
        });

        if (distance <= 35) {
            setRevealed(true);

            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Радар виявив чобіток!",
                text: "Натисни на нього, щоб забрати!",
                showConfirmButton: false,
                timer: 3500,
                timerProgressBar: true,
            });
        }
    };

    const handlePointer = (event) => {
        if (!event.isPrimary) return;

        const rect =
            event.currentTarget.getBoundingClientRect();

        scanAt(
            event.currentTarget,
            (event.clientX - rect.left) / rect.width,
            (event.clientY - rect.top) / rect.height
        );
    };

    const handleKeyDown = (event) => {
        const rect =
            event.currentTarget.getBoundingClientRect();

        let x = scan?.x ?? 0.5;
        let y = scan?.y ?? 0.5;

        switch (event.key) {
            case "ArrowLeft":
                x -= 24 / rect.width;
                break;
            case "ArrowRight":
                x += 24 / rect.width;
                break;
            case "ArrowUp":
                y -= 24 / rect.height;
                break;
            case "ArrowDown":
                y += 24 / rect.height;
                break;
            default:
                return;
        }

        event.preventDefault();

        scanAt(event.currentTarget, x, y);
    };

    const movePage = (direction) => {
        const element = modalRef.current;

        if (!element) return;

        element.scrollBy({
            top: direction * element.clientHeight * 0.55,
            behavior: "auto",
        });

        setScan(null);
    };

    const distance = scan?.distance ?? Infinity;

    const color = revealed
        ? "#16a34a"
        : distance <= 120
            ? "#ef4444"
            : distance <= 280
                ? "#f59e0b"
                : "#2861ed";

    const pulseDuration = Math.max(
        0.5,
        Math.min(2, distance / 180)
    );

    const signal = revealed ? 100 : scan?.signal || 0;

    const status = revealed
        ? "Чобіток знайдено!"
        : distance <= 120
            ? "Дуже близько!"
            : distance <= 280
                ? "Сигнал посилюється!"
                : scan
                    ? "Слабкий сигнал..."
                    : "Починай сканування!";

    return (
        <>
            {available && (
                <div className="sticky top-0 z-[45] border-b border-blue-100 bg-white/95 p-3 shadow-sm backdrop-blur-md sm:px-7 sm:py-4">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">

                            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50">

                                <svg
                                    viewBox="0 0 40 40"
                                    className="h-9 w-9"
                                    fill="none"
                                    stroke={color}
                                    strokeWidth="1.6"
                                >
                                    <circle cx="20" cy="20" r="17" />
                                    <circle cx="20" cy="20" r="11" />
                                    <circle cx="20" cy="20" r="5" />

                                    <path d="M20 3V37 M3 20H37" />

                                    <g className="origin-center motion-safe:animate-spin">
                                        <path
                                            d="M20 20V3"
                                            strokeWidth="2.5"
                                        />
                                        <path
                                            d="M20 20V3 A17 17 0 0 1 37 20Z"
                                            fill={color}
                                            opacity="0.15"
                                            stroke="none"
                                        />
                                    </g>
                                </svg>

                            </div>

                            <div>
                                <h3 className="text-sm font-black text-slate-900 sm:text-base">
                                    Святковий рентген
                                </h3>

                                <p className="text-xs text-slate-500">
                                    Тут щось заховано...
                                </p>
                            </div>

                        </div>

                        <button
                            type="button"
                            disabled={disabled}
                            aria-pressed={active}
                            onClick={() => {
                                setActive((previous) => !previous);
                                setScan(null);
                            }}
                            className={`rounded-xl px-4 py-2.5 text-xs font-bold text-white transition active:scale-95 disabled:opacity-50 sm:text-sm ${active
                                ? "bg-slate-700 hover:bg-slate-800"
                                : "bg-blue-600 hover:bg-blue-700"
                                }`}
                        >
                            {active
                                ? "Вимкнути рентген"
                                : "Увімкнути рентген"}
                        </button>

                    </div>

                    {active && (
                        <div className="mt-3">

                            <p className="text-xs leading-5 text-slate-500">
                                Води курсором або пальцем по деталях
                                оголошення. Що сильніший сигнал,
                                то ближче чобіток!
                            </p>

                            <div className="mt-3 flex items-center justify-between gap-2">

                                <span
                                    aria-live="polite"
                                    className="text-xs font-bold sm:text-sm"
                                    style={{ color }}
                                >
                                    {status}
                                </span>

                                <span
                                    className="text-sm font-black"
                                    style={{ color }}
                                >
                                    {signal}%
                                </span>

                            </div>

                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">

                                <div
                                    className="h-full rounded-full transition-all duration-150"
                                    style={{
                                        width: `${signal}%`,
                                        backgroundColor: color,
                                    }}
                                />

                            </div>

                            <div className="mt-3 flex justify-center gap-2">

                                <button
                                    type="button"
                                    onClick={() => movePage(-1)}
                                    className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600"
                                >
                                    ↑ Вище
                                </button>

                                <button
                                    type="button"
                                    onClick={() => movePage(1)}
                                    className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600"
                                >
                                    ↓ Нижче
                                </button>

                            </div>

                        </div>
                    )}

                </div>
            )}

            <div className="relative">

                {children}

                {available && active && (
                    <div
                        tabIndex={0}
                        onPointerDown={handlePointer}
                        onPointerMove={handlePointer}
                        onPointerLeave={() => setScan(null)}
                        onPointerCancel={() => setScan(null)}
                        onKeyDown={handleKeyDown}
                        aria-label="Зона пошуку чобітка. Для руху радара можна використовувати стрілки клавіатури."
                        className={`absolute inset-0 z-30 touch-none select-none bg-slate-900/10 outline-none ${revealed
                            ? "cursor-default"
                            : "cursor-none"
                            }`}
                    >

                        {scan && !revealed && (
                            <div
                                className="pointer-events-none absolute z-10 h-28 w-28 -translate-x-1/2 -translate-y-1/2 sm:h-36 sm:w-36"
                                style={{
                                    left: `${scan.x * 100}%`,
                                    top: `${scan.y * 100}%`,
                                }}
                            >

                                <div
                                    className="absolute inset-0 rounded-full border-2 motion-safe:animate-pulse"
                                    style={{
                                        borderColor: color,
                                        backgroundColor: `${color}18`,
                                        boxShadow: `0 0 25px ${color}55`,
                                        animationDuration: `${pulseDuration}s`,
                                    }}
                                />

                                <div
                                    className="absolute inset-3 rounded-full border"
                                    style={{ borderColor: color }}
                                />

                                <div
                                    className="absolute inset-7 rounded-full border"
                                    style={{ borderColor: color }}
                                />

                                <div
                                    className="absolute left-1/2 top-0 h-full w-px"
                                    style={{ backgroundColor: color }}
                                />

                                <div
                                    className="absolute left-0 top-1/2 h-px w-full"
                                    style={{ backgroundColor: color }}
                                />

                                <div
                                    className="absolute inset-0 rounded-full motion-safe:animate-spin"
                                    style={{
                                        background: `conic-gradient(
                                            from 0deg,
                                            transparent 0deg,
                                            transparent 260deg,
                                            ${color}55 360deg
                                        )`,
                                        animationDuration: `${pulseDuration}s`,
                                    }}
                                />

                                <div
                                    className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white"
                                    style={{
                                        borderColor: color,
                                    }}
                                />

                            </div>
                        )}

                    </div>
                )}

                {available && revealed && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={(event) => {
                            event.stopPropagation();
                            onCollect();
                        }}
                        aria-label="Забрати фінальний чобіток"
                        className="absolute z-40 h-20 w-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-manipulation transition-transform hover:scale-110 disabled:opacity-50 motion-safe:animate-pulse sm:h-28 sm:w-28"
                        style={{
                            left: `${target.x * 100}%`,
                            top: `${target.y * 100}%`,
                        }}
                    >

                        <div className="absolute inset-0 rounded-full bg-emerald-400/30 blur-xl" />

                        <img
                            src="/images/contest-boot.png"
                            alt=""
                            draggable={false}
                            className="relative h-full w-full object-contain drop-shadow-xl"
                        />

                    </button>
                )}

            </div>
        </>
    );
};
export default function RealEstateDetailsModal({
    listing,
    onClose,
    onSelectRelated,
}) {
    const navigate = useNavigate();
    const modalRef = useRef(null);
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const [currentUser, setCurrentUser] = useState(undefined);
    const [currentTime, setCurrentTime] = useState(Date.now());

    useEffect(() => {
        return onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
        });
    }, []);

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
        if (!listing?.id) return;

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
    }, [listing?.id]);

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
            });
        } catch (error) {
            console.error(
                "Помилка копіювання контакту:",
                error
            );
        }
    };

    const handleOpenChat = async () => {
        if (currentUser === undefined) return;

        if (!currentUser) {
            await Swal.fire({
                icon: "info",
                title: "Потрібна авторизація",
                text: "Щоб написати автору, увійдіть у свій обліковий запис RBoard.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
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
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-4"
            onMouseDown={onClose}
            role="presentation"
        >
            <article
                ref={modalRef}
                className="listing-modal-scroll relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl"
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
                    className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-500 shadow-sm transition hover:bg-slate-100 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
                >
                    <X size={19} />
                </button>

                {/* Шапка */}
                <header className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-blue-50 via-white to-purple-50 p-5 pr-14 sm:p-8 sm:pr-20">
                    <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-200/30 blur-3xl" />

                    <div className="relative z-10">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-bold text-white">
                                {listing.type ||
                                    listing.category ||
                                    "Продаж"}
                            </span>

                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                                <Handshake size={14} />
                                Партнер
                            </span>

                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                <Clock3 size={15} />
                                {formatDate(listing.createdAt)}
                            </span>
                        </div>

                        <h2
                            id="real-estate-modal-title"
                            className="mt-4 break-words text-2xl font-black leading-tight text-slate-950 sm:mt-5 sm:text-3xl"
                        >
                            {listing.title || "Об'єкт нерухомості"}
                        </h2>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600 sm:text-sm">
                            <span className="inline-flex items-start gap-1.5">
                                <MapPin
                                    size={17}
                                    className="shrink-0 text-blue-600"
                                />
                                {location}
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Eye
                                    size={17}
                                    className="text-blue-600"
                                />
                                Перегляди:{" "}
                                <b className="text-blue-600">
                                    {listing.views ?? 0}
                                </b>
                            </span>

                            {remainingTime && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock3
                                        size={17}
                                        className="text-blue-600"
                                    />
                                    Активне ще:{" "}
                                    <b className="text-blue-600">
                                        {remainingTime}
                                    </b>
                                </span>
                            )}
                        </div>
                    </div>
                </header>

                {/* Основна частина */}
                <EstateRadar
                    key={listing.id}
                    available={
                        canCollectBoots &&
                        !hasFound("z9m6k3v8r2")
                    }
                    onCollect={() => claimItem("z9m6k3v8r2")}
                    disabled={Boolean(claimingBootId)}
                    modalRef={modalRef}
                >
                        <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8">

                            {/* Ліва колонка */}
                            <section className="min-w-0">
                                {/* Ціна */}

                                <div className="border-b border-slate-100 pb-4">
                                    <p className="text-xs font-medium text-slate-500">
                                        Вартість об'єкта
                                    </p>

                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                                        <div className="flex flex-wrap items-baseline gap-1.5">
                                            <span className="break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                                                {price}
                                            </span>

                                            {priceSuffix && (
                                                <span className="text-xs font-medium text-slate-500">
                                                    {priceSuffix}
                                                </span>
                                            )}
                                        </div>

                                        {realEstate.negotiable === true && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                                                <CheckCircle2 size={13} />
                                                Можливий торг
                                            </span>
                                        )}
                                    </div>
                                </div>


                                {/* Характеристики */}

                                {/* Характеристики нерухомості */}
                                <div className="mt-5">
                                    <h3 className="mb-2 text-sm font-semibold text-slate-800">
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


                                {/* Опис, якщо є */}
                                {(listing.comment || listing.description) && (
                                    <div className="mt-6">
                                        <h3 className="text-base font-black text-slate-950">
                                            Опис об'єкта
                                        </h3>

                                        <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-slate-700">
                                            {listing.comment || listing.description}
                                        </p>
                                    </div>
                                )}

                                {/* Та сама галерея, що в стандартній модалці */}
                                <ListingImageGallery
                                    images={listing.images || []}
                                />

                                {/* Відеоогляд */}
                                <FacebookVideo
                                    video={video}
                                    listingId={listing.id}
                                />
                            </section>

                            {/* Права колонка: контакти та чат */}
                            <aside className="h-fit min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                                <h3 className="text-base font-black text-slate-950">
                                    Контактна інформація
                                </h3>

                                <div className="mt-5 space-y-5">
                                    <ListingAuthor listing={listing} />

                                    {phoneRows.length === 0 &&
                                        socialLinks.length === 0 ? (
                                        <p className="text-xs font-semibold text-slate-600">
                                            Контакти не вказано
                                        </p>
                                    ) : (
                                        <div className="space-y-4">
                                            {phoneRows.length > 0 && (
                                                <div>
                                                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                                                        Телефон та месенджери
                                                    </p>

                                                    <div className="space-y-2">
                                                        {phoneRows.map((row) => (
                                                            <div
                                                                key={row.normalized}
                                                                className="rounded-xl border border-slate-200 bg-white p-2.5"
                                                            >
                                                                <div className="flex flex-wrap gap-1.5">
                                                                    {row.services.map(
                                                                        (service) => (
                                                                            <span
                                                                                key={service}
                                                                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-700"
                                                                            >
                                                                                <span className="text-blue-600">
                                                                                    {getServiceIcon(service)}
                                                                                </span>

                                                                                {serviceLabels[service]}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </div>

                                                                <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2">
                                                                    <span className="min-w-0 flex-1 break-all text-sm font-bold text-slate-900">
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
                                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 transition hover:bg-blue-50"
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
                                                <div className="border-t border-slate-200 pt-3">
                                                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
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
                                                                            "border-slate-200 bg-white text-slate-700"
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
                                            <div className="border-t border-slate-200 pt-4">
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
                                                disabled={currentUser === undefined}
                                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                                            >
                                                <MessageCircle size={18} />
                                                Написати автору
                                            </button>
                                        )}
                                </div>
                            </aside>
                        </div>
                </EstateRadar>

                {/* Схожі об'єкти саме цього партнера */}
                <PartnerRelatedListings
                    listing={listing}
                    onSelectRelated={onSelectRelated}
                />
            </article>
        </div>
    );
}
