import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";

import {
    X,
    Info,
    ListChecks,
    Phone,
    Images,
    Video,
    Eye,
    MapPin,
    CalendarDays,
    Clock3,
    Copy,
    Check,
} from "lucide-react";

import Swal from "sweetalert2";

import ListingImageGallery from "../media/ListingImageGallery";

import ListingAdditionalLinksDisplay from "../details/ListingAdditionalLinksDisplay";

import UserManagedListingActions from "./UserManagedListingActions";

import {
    getUserManagedListingConfig,
} from "../../../utils/listings/userManagedListingConfig";

import {
    formatListingDate,
    getListingStatusData,
    isListingExpired,
    getListingRemainingTime,
    getListingLocation,
    getListingContacts,
    getSafeUrl,
} from "../../../utils/listings/userManagedListingUtils";


// =====================================
// ДОПОМІЖНИЙ КОМПОНЕНТ ІНФОРМАЦІЇ
// =====================================

const InfoItem = ({
    label,
    value,
    Icon,
    valueClassName = "text-slate-800",
}) => (

    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">

        <div className="flex items-center gap-1.5 text-xs text-slate-500">

            {Icon && (
                <Icon
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.8}
                />
            )}

            {label}

        </div>

        <p className={`mt-1.5 break-words text-sm font-medium ${valueClassName}`}>

            {value ?? "Не вказано"}

        </p>

    </div>
);


// =====================================
// КОНТАКТНІ ДАНІ
// =====================================

const getContacts = (listing) => {

    const {
        groupedContacts,
        socialLinks,
    } = getListingContacts(listing);

    return [

        ...groupedContacts.map((contact) => ({
            key: `phone-${contact.normalizedValue}`,
            label: contact.labels.join(", "),
            value: contact.value,
        })),

        ...socialLinks.map((contact) => ({
            key: `social-${contact.key}`,
            label: contact.label,
            value: contact.value,
            href: getSafeUrl(
                contact.value,
                contact.key
            ),
        })),

    ];
};


// =====================================
// КАРТКА КОНТАКТУ
// =====================================

const ContactItem = ({
    contact,
}) => {

    const [copied, setCopied] =
        useState(false);

    const timerRef = useRef(null);


    useEffect(() => {

        return () => {
            clearTimeout(timerRef.current);
        };

    }, []);


    const handleCopy = async () => {

        try {

            await navigator.clipboard.writeText(
                contact.value
            );

            setCopied(true);

            clearTimeout(timerRef.current);

            timerRef.current = setTimeout(() => {
                setCopied(false);
            }, 1500);

        } catch (error) {

            console.error(
                "Не вдалося скопіювати контакт:",
                error
            );

        }
    };


    return (

        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">

            <div className="min-w-0">

                <p className="text-xs text-slate-500">
                    {contact.label}
                </p>

                {contact.href ? (

                    <a
                        href={contact.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block break-all text-sm font-medium text-[#2861ed] hover:underline"
                    >
                        {contact.value}
                    </a>

                ) : (

                    <p className="mt-1 break-all text-sm font-medium text-slate-800">

                        {contact.value}

                    </p>

                )}

            </div>


            <button
                type="button"
                onClick={handleCopy}
                title="Копіювати контакт"
                aria-label="Копіювати контакт"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
            >

                {copied ? (

                    <Check
                        className="h-4 w-4 text-emerald-600"
                    />

                ) : (

                    <Copy
                        className="h-4 w-4"
                        strokeWidth={1.8}
                    />

                )}

            </button>

        </div>
    );
};


// =====================================
// МОДАЛЬНЕ ВІКНО
// =====================================

const UserManagedListingDetailsModal = ({
    listing,

    deleting = false,

    onDelete,

    onClose,

}) => {

    const titleId = useId();

    const dialogRef = useRef(null);

    const contentRef = useRef(null);

    const closeButtonRef = useRef(null);

    const onCloseRef = useRef(onClose);

    const deletingRef = useRef(deleting);


    const [activeTab, setActiveTab] =
        useState("general");


    const listingId = listing?.id;


    useEffect(() => {

        onCloseRef.current = onClose;

        deletingRef.current = deleting;

    }, [onClose, deleting]);


    // =====================================
    // СКИДАННЯ ВКЛАДКИ
    // =====================================

    useEffect(() => {

        setActiveTab("general");

    }, [listingId]);


    useEffect(() => {

        contentRef.current?.scrollTo({
            top: 0,
        });

    }, [activeTab]);


    // =====================================
    // БЛОКУВАННЯ ПРОКРУЧУВАННЯ
    // ТА КЕРУВАННЯ ФОКУСОМ
    // =====================================

    useEffect(() => {

        if (!listingId) return;

        const previousOverflow =
            document.body.style.overflow;

        const previousFocus =
            document.activeElement;


        document.body.style.overflow = "hidden";

        closeButtonRef.current?.focus();


        const handleKeyDown = (event) => {

            // Не втручаємося в роботу SweetAlert2

            if (Swal.isVisible()) {
                return;
            }

            const dialog = dialogRef.current;

            if (!dialog) return;


            // Галерея або інша вкладена модалка
            // повинна обробити клавішу самостійно

            const nestedDialog =
                dialog.querySelector(
                    '[role="dialog"][aria-modal="true"]'
                );

            if (nestedDialog) {
                return;
            }


            if (
                event.key === "Escape" &&
                !event.defaultPrevented &&
                !deletingRef.current
            ) {

                event.preventDefault();

                onCloseRef.current?.();

                return;
            }


            // Утримуємо Tab усередині модалки

            if (event.key !== "Tab") {
                return;
            }


            const focusableElements = [
                ...dialog.querySelectorAll(
                    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, iframe, [tabindex]:not([tabindex="-1"])'
                ),
            ].filter(
                (element) =>
                    element.getClientRects().length > 0
            );


            const firstElement =
                focusableElements[0];

            const lastElement =
                focusableElements[
                focusableElements.length - 1
                ];

            if (!firstElement) return;


            if (
                !dialog.contains(document.activeElement)
            ) {

                event.preventDefault();

                firstElement.focus();

                return;
            }


            if (
                event.shiftKey &&
                document.activeElement === firstElement
            ) {

                event.preventDefault();

                lastElement.focus();

            } else if (
                !event.shiftKey &&
                document.activeElement === lastElement
            ) {

                event.preventDefault();

                firstElement.focus();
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

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }

        };

    }, [listingId]);


    if (!listing) {
        return null;
    }


    // =====================================
    // ПІДГОТОВКА ДАНИХ
    // =====================================

    const config =
        getUserManagedListingConfig(listing);

    const Details = config.Details;

    const VideoComponent = config.Video;


    const statusData =
        getListingStatusData(listing);

    const isExpired =
        isListingExpired(listing);

    const remainingTime =
        getListingRemainingTime(listing);


    const location =
        getListingLocation(listing);


    const contacts =
        getContacts(listing);


    const images =
        Array.isArray(listing.images)
            ? listing.images
            : [];


    const additionalLinks =
        Array.isArray(listing.additionalLinks)
            ? listing.additionalLinks
            : [];


    const description =
        listing.comment ||
        listing.description ||
        "";


    const rejectionReason =
        listing.moderation?.rejectionReason;


    const hasVideo =
        config.hasVideo &&
        Boolean(VideoComponent) &&
        typeof listing.realEstate?.video?.url === "string" &&
        /^https:\/\/([a-z0-9-]+\.)*facebook\.com\//i.test(
            listing.realEstate.video.url.trim()
        );


    const tabs = [

        {
            id: "general",
            label: "Основне",
            Icon: Info,
        },

        ...(Details
            ? [{
                id: "specifications",
                label: "Характеристики",
                Icon: ListChecks,
            }]
            : []
        ),

        {
            id: "contacts",
            label: "Контакти",
            Icon: Phone,
        },

        {
            id: "images",
            label: "Фото",
            Icon: Images,
            count: images.length,
        },

        ...(hasVideo
            ? [{
                id: "video",
                label: "Відео",
                Icon: Video,
            }]
            : []
        ),

    ];


    const currentTab = tabs.some(
        (tab) => tab.id === activeTab
    )
        ? activeTab
        : "general";


    const handleClose = () => {

        if (!deleting) {
            onClose?.();
        }
    };


    return createPortal(

        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {

                if (
                    event.target ===
                    event.currentTarget
                ) {
                    handleClose();
                }

            }}
        >

            <article
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="flex h-[90vh] max-h-[850px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            >


                {/* ========================== */}
                {/* ЗАГОЛОВОК */}
                {/* ========================== */}

                <header className="shrink-0 border-b border-slate-200 px-4 py-4 sm:px-6">

                    <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-1.5">

                                <span className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 text-[11px] font-medium text-[#2861ed]">

                                    {listing.type || "Інше"}

                                </span>


                                <span className={`rounded-md border px-2 py-1 text-[11px] font-medium ${statusData.className}`}>

                                    {statusData.label}

                                </span>


                                {listing.listingKind === "partner" && (

                                    <span className="rounded-md border border-violet-100 bg-violet-50 px-2 py-1 text-[11px] font-medium text-violet-700">

                                        {config.label}

                                    </span>

                                )}

                            </div>


                            <h2
                                id={titleId}
                                className="mt-2 break-words text-xl font-semibold leading-snug text-slate-950 sm:text-2xl"
                            >

                                {listing.title || "Без назви"}

                            </h2>


                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 sm:text-sm">

                                {location && (

                                    <span className="inline-flex items-center gap-1.5">

                                        <MapPin
                                            className="h-4 w-4 shrink-0"
                                            strokeWidth={1.8}
                                        />

                                        {location}

                                    </span>

                                )}


                                <span className="inline-flex items-center gap-1.5">

                                    <Eye
                                        className="h-4 w-4"
                                        strokeWidth={1.8}
                                    />

                                    {Number(listing.views) || 0}

                                    {" "}переглядів

                                </span>

                            </div>

                        </div>


                        <button
                            ref={closeButtonRef}
                            type="button"
                            disabled={deleting}
                            onClick={handleClose}
                            aria-label="Закрити модальне вікно"
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                        >

                            <X
                                className="h-5 w-5"
                                strokeWidth={1.8}
                            />

                        </button>

                    </div>

                </header>


                {/* ========================== */}
                {/* ВКЛАДКИ */}
                {/* ========================== */}

                <div className="shrink-0 overflow-x-auto border-b border-slate-200 px-3 py-2 sm:px-5">

                    <div className="flex min-w-max items-center gap-1">

                        {tabs.map((tab) => (

                            <button
                                key={tab.id}
                                type="button"
                                onClick={() =>
                                    setActiveTab(tab.id)
                                }
                                aria-pressed={
                                    currentTab === tab.id
                                }
                                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition sm:text-sm ${currentTab === tab.id

                                    ? "bg-blue-50 text-[#2861ed]"

                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                                    }`}
                            >

                                <tab.Icon
                                    className="h-4 w-4"
                                    strokeWidth={1.8}
                                />

                                {tab.label}


                                {tab.count !== undefined && (

                                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] tabular-nums">

                                        {tab.count}

                                    </span>

                                )}

                            </button>

                        ))}

                    </div>

                </div>


                {/* ========================== */}
                {/* ПРОКРУЧУВАНИЙ ВМІСТ */}
                {/* ========================== */}

                <div
                    ref={contentRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6"
                >


                    {/* ОСНОВНА ІНФОРМАЦІЯ */}

                    {currentTab === "general" && (

                        <div className="space-y-5">


                            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">

                                <InfoItem
                                    Icon={CalendarDays}
                                    label="Створено"
                                    value={formatListingDate(
                                        listing.createdAt,
                                        false
                                    )}
                                />


                                <InfoItem
                                    Icon={Clock3}
                                    label={
                                        isExpired
                                            ? "Завершено"
                                            : "Активне до"
                                    }
                                    value={formatListingDate(
                                        listing.expiresAt,
                                        false
                                    )}
                                    valueClassName={
                                        remainingTime
                                            ? "text-emerald-700"
                                            : "text-slate-800"
                                    }
                                />


                                <InfoItem
                                    Icon={Eye}
                                    label="Перегляди"
                                    value={Number(listing.views) || 0}
                                />


                                <InfoItem
                                    Icon={Clock3}
                                    label="Залишилося"
                                    value={remainingTime || "—"}
                                    valueClassName={
                                        remainingTime
                                            ? "text-emerald-700"
                                            : "text-slate-800"
                                    }
                                />

                            </div>


                            {/* Причина відхилення */}

                            {listing.status === "cancelled" &&
                                rejectionReason && (

                                    <div className="rounded-xl border border-red-200 bg-red-50 p-4">

                                        <h3 className="text-sm font-medium text-red-700">

                                            Причина відхилення

                                        </h3>

                                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-red-600">

                                            {rejectionReason}

                                        </p>

                                    </div>

                                )}


                            {/* Основні дані */}

                            <div className="grid gap-2.5 sm:grid-cols-2">

                                <InfoItem
                                    label="Автор оголошення"
                                    value={
                                        listing.authorName ||
                                        "Не вказано"
                                    }
                                />

                                <InfoItem
                                    Icon={MapPin}
                                    label="Місцезнаходження"
                                    value={
                                        location ||
                                        "Не вказано"
                                    }
                                />

                            </div>


                            {/* Повний опис */}

                            <section>

                                <h3 className="mb-2.5 text-sm font-medium text-slate-900">

                                    Опис оголошення

                                </h3>

                                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">

                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">

                                        {description ||
                                            "Опис відсутній."}

                                    </p>

                                </div>

                            </section>

                        </div>

                    )}


                    {/* ХАРАКТЕРИСТИКИ */}

                    {currentTab === "specifications" &&
                        Details && (

                            <Details
                                listing={listing}
                                mode="specifications"
                            />

                        )}


                    {/* КОНТАКТИ */}

                    {currentTab === "contacts" && (

                        <div className="space-y-4">

                            <InfoItem
                                label="Автор оголошення"
                                value={
                                    listing.authorName ||
                                    "Не вказано"
                                }
                            />


                            {listing.hidePhone === true && (

                                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-700">

                                    Основний номер телефону
                                    приховано в публічних
                                    деталях оголошення.

                                </div>

                            )}


                            <div>

                                <h3 className="mb-2.5 text-sm font-medium text-slate-900">

                                    Контактні дані

                                </h3>


                                {contacts.length > 0 ? (

                                    <div className="grid gap-2.5 sm:grid-cols-2">

                                        {contacts.map((contact) => (

                                            <ContactItem
                                                key={contact.key}
                                                contact={contact}
                                            />

                                        ))}

                                    </div>

                                ) : (

                                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">

                                        Контакти не вказано.

                                    </p>

                                )}

                            </div>


                            {additionalLinks.length > 0 && (

                                <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">

                                    <ListingAdditionalLinksDisplay
                                        links={additionalLinks}
                                    />

                                </section>

                            )}

                        </div>

                    )}


                    {/* ФОТОГРАФІЇ */}

                    {currentTab === "images" && (

                        <section>

                            <div className="mb-4 flex items-center justify-between gap-2">

                                <h3 className="text-sm font-medium text-slate-900">

                                    Фотографії оголошення

                                </h3>

                                <span className="text-xs text-slate-500">

                                    {images.length} фото

                                </span>

                            </div>


                            {images.length > 0 ? (

                                <ListingImageGallery
                                    images={images}
                                />

                            ) : (

                                <div className="rounded-xl border border-slate-200 bg-slate-50 py-12 text-center">

                                    <Images
                                        className="mx-auto h-10 w-10 text-slate-300"
                                        strokeWidth={1.5}
                                    />

                                    <p className="mt-3 text-sm text-slate-500">

                                        Фотографії відсутні

                                    </p>

                                </div>

                            )}

                        </section>

                    )}


                    {/* ВІДЕО НЕРУХОМОСТІ */}

                    {currentTab === "video" &&
                        hasVideo && (

                            <VideoComponent
                                video={listing.realEstate.video}
                                listingId={listing.id}
                                standalone={true}
                            />

                        )}


                </div>


                {/* ========================== */}
                {/* НИЖНЯ ПАНЕЛЬ КЕРУВАННЯ */}
                {/* ========================== */}

                <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={deleting}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                    >

                        Закрити

                    </button>


                    <UserManagedListingActions
                        listing={listing}

                        deleting={deleting}

                        onDelete={onDelete}

                        compact={false}

                        variant="modal"
                    />

                </footer>

            </article>

        </div>,

        document.body
    );
};

export default UserManagedListingDetailsModal;