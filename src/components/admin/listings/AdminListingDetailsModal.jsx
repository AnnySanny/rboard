import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Swal from "sweetalert2";

import {
    X,
    ClipboardList,
    LayoutGrid,
    SlidersHorizontal,
    ContactRound,
    Images,
    UserRound,
    MapPin,
    CalendarDays,
    Clock3,
    Eye,
    AlignLeft,
    ShieldCheck,
    ArrowUpRight,
    Link2,
    Phone,
    ImageOff,
    Info,
    Video,
} from "lucide-react";

import PartnerListingDetails from "./partnerTypes/PartnerListingDetails";
import ProductListingDetails from "../../partners/retail/management/ProductListingDetails";
import RealEstateDetails from "../../partners/realEstate/management/RealEstateDetails";

import FacebookVideo, {
    getFacebookUrl,
} from "../../partners/realEstate/video/FacebookVideo";
import ListingImageGallery from "../../listings/media/ListingImageGallery";
import ListingAdditionalLinksDisplay from "../../listings/details/ListingAdditionalLinksDisplay";


/* =========================================
   ДОПОМІЖНІ КОМПОНЕНТИ
========================================= */

const SectionTitle = ({ icon: Icon, children }) => (
    <div className="mb-3 flex items-center gap-2">

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Icon
                className="h-4 w-4"
                strokeWidth={1.8}
            />
        </div>

        <h4 className="text-sm font-semibold text-primary">
            {children}
        </h4>

    </div>
);


const DetailRow = ({ label, children, highlight = false }) => (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">

        <span className="text-xs text-tertiary">
            {label}
        </span>

        <div className={`break-words text-right text-xs font-medium sm:text-sm ${highlight
            ? "text-accent"
            : "text-secondary"
            }`}>
            {children}
        </div>

    </div>
);


const EmptySection = ({ icon: Icon, children }) => (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted px-4 py-10 text-center">

        <Icon
            className="h-8 w-8 text-tertiary"
            strokeWidth={1.5}
        />

        <p className="mt-3 text-sm text-tertiary">
            {children}
        </p>

    </div>
);


/* =========================================
   МОДАЛЬНЕ ВІКНО
========================================= */

const AdminListingDetailsModal = ({
    listing,
    statusData,
    isExpired,
    isAuthenticated,
    listingContacts = [],
    remainingTime,
    formatDate,
    navigate,
    onClose,
    children,
}) => {

    const [activeTab, setActiveTab] =
        useState("general");

    const dialogRef = useRef(null);
    const closeButtonRef = useRef(null);
    const contentRef = useRef(null);

    const isPartner =
        listing.listingKind === "partner";
    const isRealEstate =
        isPartner &&
        listing.partnerType === "real_estate";

const hasRealEstateVideo =
    isRealEstate &&
    Boolean(
        getFacebookUrl(
            listing.realEstate?.video?.url
        )
    );


    const images = Array.isArray(listing.images)
        ? listing.images
        : [];

    const additionalLinks =
        Array.isArray(listing.additionalLinks)
            ? listing.additionalLinks
            : [];

    const location = [
        listing.city?.name,
        listing.city?.region,
        listing.street,
    ]
        .filter(Boolean)
        .join(", ");

    const partnerLabel =
        listing.partnerType === "real_estate"
            ? "Нерухомість"
            : listing.partnerType === "retail"
                ? "Товари"
                : "Партнерське";


    /* =========================================
       ВКЛАДКИ
    ========================================= */

    const tabs = [
        {
            key: "general",
            label: "Основне",
            icon: LayoutGrid,
        },

        ...(isPartner
            ? [{
                key: "specifications",
                label: "Характеристики",
                icon: SlidersHorizontal,
            }]
            : []),

        {
            key: "contacts",
            label: "Контакти",
            icon: ContactRound,
        },
        {
            key: "images",
            label: "Фотографії",
            icon: Images,
            count: images.length,
        },
        ...(hasRealEstateVideo
            ? [{
                key: "video",
                label: "Відео",
                icon: Video,
            }]
            : []),
    ];


    /* =========================================
       ПРОКРУЧУВАННЯ ТА ФОКУС
    ========================================= */
    useEffect(() => {
        const previousFocusedElement =
            document.activeElement;

        document.body.classList.add(
            "rboard-admin-modal-open"
        );

        closeButtonRef.current?.focus({
            preventScroll: true,
        });

        return () => {
            document.body.classList.remove(
                "rboard-admin-modal-open"
            );

            if (previousFocusedElement?.isConnected) {
                previousFocusedElement.focus({
                    preventScroll: true,
                });
            }
        };
    }, []);


    useEffect(() => {
        if (contentRef.current) {
            contentRef.current.scrollTop = 0;
        }
    }, [activeTab]);


    useEffect(() => {
        if (
            (!isPartner &&
                activeTab === "specifications") ||

            (!hasRealEstateVideo &&
                activeTab === "video")
        ) {
            setActiveTab("general");
        }
    }, [
        isPartner,
        hasRealEstateVideo,
        activeTab,
    ]);


    const handleKeyDown = (event) => {

        // Не втручаємося в роботу SweetAlert2
        if (
            Swal.isVisible() &&
            !Swal.getPopup()?.classList.contains("swal2-toast")
        ) {
            return;
        }

        // Не перехоплюємо клавіші вкладених модалок
        if (
            !dialogRef.current?.contains(event.target) ||
            event.target.closest?.('[role="dialog"]') !==
            dialogRef.current
        ) {
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            onClose();
            return;
        }

        // Утримуємо фокус всередині модального вікна
        if (event.key === "Tab") {
            const elements = Array.from(
                dialogRef.current.querySelectorAll(
                    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
                )
            ).filter(
                (element) =>
                    element.tabIndex >= 0 &&
                    element.getClientRects().length > 0
            );

            const first = elements[0];
            const last = elements[elements.length - 1];

            if (
                event.shiftKey &&
                document.activeElement === first
            ) {
                event.preventDefault();
                last?.focus();

            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();
                first?.focus();
            }
        }
    };


    /* =========================================
       ОСНОВНА ІНФОРМАЦІЯ
    ========================================= */

    const renderGeneral = () => (
        <div className="space-y-4">

            {/* Автор та розташування */}

            <div className="grid gap-3 sm:grid-cols-2">

                <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">

                    <SectionTitle icon={UserRound}>
                        Автор оголошення
                    </SectionTitle>

                    {isAuthenticated && listing.author?.uid ? (

                        <button
                            type="button"
                            onClick={() => {
                                onClose();

                                navigate(
                                    `/dashboard/users/${encodeURIComponent(
                                        listing.author.uid
                                    )}`
                                );
                            }}
                            className="flex max-w-full items-center gap-1.5 break-words text-left text-sm font-medium text-accent transition hover:underline"
                        >
                            <span className="min-w-0 break-words">
                                {listing.authorName || "Користувач"}
                            </span>

                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                        </button>

                    ) : (

                        <p className="break-words text-sm text-secondary">
                            {listing.authorName || "Не вказано"}
                        </p>

                    )}

                    <p className="mt-1.5 text-xs text-tertiary">
                        {isAuthenticated
                            ? "Авторизований користувач"
                            : "Гість сайту"}
                    </p>

                </div>


                <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">

                    <SectionTitle icon={MapPin}>
                        Розташування
                    </SectionTitle>

                    <p className="break-words text-sm font-medium text-secondary">
                        {location || "Не вказано"}
                    </p>

                </div>

            </div>


            {/* Дати та термін дії */}

            <div className="rounded-2xl border border-border bg-surface p-4">

                <SectionTitle icon={CalendarDays}>
                    Термін публікації
                </SectionTitle>

                <div className="divide-y divide-border">

                    <DetailRow label="Дата створення">
                        {formatDate(listing.createdAt)}
                    </DetailRow>

                    {listing.approvedAt && (
                        <DetailRow label="Дата публікації">
                            {formatDate(listing.approvedAt)}
                        </DetailRow>
                    )}

                    {listing.expiresAt &&
                        (
                            listing.status === "approved" ||
                            listing.status === "expired"
                        ) && (

                            <>
                                <DetailRow
                                    label={
                                        isExpired
                                            ? "Термін завершився"
                                            : "Активне до"
                                    }
                                >
                                    {formatDate(listing.expiresAt)}
                                </DetailRow>

                                {!isExpired && remainingTime && (

                                    <DetailRow
                                        label="Залишилося"
                                        highlight
                                    >
                                        <span className="inline-flex items-center gap-1.5 tabular-nums">

                                            <Clock3 className="h-3.5 w-3.5" />

                                            {remainingTime.days} дн.{" "}
                                            {remainingTime.hours} год.{" "}
                                            {remainingTime.minutes} хв.

                                        </span>
                                    </DetailRow>

                                )}
                            </>

                        )}

                </div>

            </div>


            {/* Опис */}

            <div className="rounded-2xl border border-border bg-surface p-4">

                <SectionTitle icon={AlignLeft}>
                    Опис оголошення
                </SectionTitle>

                <div className="rounded-xl bg-muted px-3.5 py-3">

                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-secondary">
                        {listing.comment ||
                            "Коментар до оголошення не додано."}
                    </p>

                </div>

            </div>


            {/* Гостьовий ліміт */}

            {listing.guestLimit && (

                <div className="flex items-start gap-3 rounded-2xl border border-warning-border bg-warning-soft/70 p-4">

                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />

                    <div>
                        <p className="text-sm font-medium text-warning">
                            Гостьовий ліміт
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-warning">
                            Після цієї публікації залишилося{" "}

                            <span className="font-semibold">
                                {listing.guestLimit
                                    ?.attemptsLeftAfterSubmission ?? "—"}

                                {" із "}

                                {listing.guestLimit
                                    ?.maximumAttempts ?? 3}
                            </span>

                            {" "}доступних публікацій.
                        </p>
                    </div>

                </div>

            )}

        </div>
    );


    /* =========================================
       ХАРАКТЕРИСТИКИ
    ========================================= */
    const renderSpecifications = () => {

        if (isRealEstate) {
            return (
                <RealEstateDetails
                    key="real-estate-specifications"
                    listing={listing}
                    mode="specifications"
                />
            );
        }

        if (listing.partnerType === "retail") {
            return (
                <ProductListingDetails
                    listing={listing}
                />
            );
        }

        return (
            <PartnerListingDetails
                listing={listing}
            />
        );
    };


    /* =========================================
       КОНТАКТИ
    ========================================= */

    const renderContacts = () => (

        <div className="space-y-4">

            <div className="rounded-2xl border border-border bg-surface p-4">

                <SectionTitle icon={Phone}>
                    Контактна інформація
                </SectionTitle>

                {listingContacts.length > 0 ? (

                    <div className="divide-y divide-border">

                        {listingContacts.map((contact, index) => (

                            <div
                                key={contact.key}
                                className="flex min-w-0 flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                            >

                                <span className="text-xs text-tertiary">
                                    {contact.labels.join(", ")}
                                </span>

                                <div className="min-w-0 text-sm font-medium">

                                    {contact.type === "link" ? (

                                        <a
                                            href={
                                                /^https?:\/\//i.test(contact.value)
                                                    ? contact.value
                                                    : `https://${contact.value}`
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex max-w-full items-center gap-1.5 break-all text-accent hover:underline"
                                        >

                                            <span className="min-w-0 break-all">
                                                {contact.value}
                                            </span>

                                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />

                                        </a>

                                    ) : (

                                        <span className="break-all text-secondary">

                                            {contact.value}

                                            {index === 0 &&
                                                listing.hidePhone === true && (

                                                    <span className="ml-2 rounded-md bg-accent-soft px-1.5 py-1 text-[10px] font-medium text-accent">
                                                        Приховано
                                                    </span>

                                                )}

                                        </span>

                                    )}

                                </div>

                            </div>

                        ))}

                    </div>

                ) : (

                    <EmptySection icon={ContactRound}>
                        Контактну інформацію не вказано.
                    </EmptySection>

                )}

            </div>


            {/* Додаткові посилання */}

            {additionalLinks.length > 0 && (

                <div className="min-w-0 rounded-2xl border border-border bg-surface p-4">

                    <SectionTitle icon={Link2}>
                        Додаткові посилання
                    </SectionTitle>

                    <ListingAdditionalLinksDisplay
                        links={additionalLinks}
                    />

                </div>

            )}

        </div>

    );


    /* =========================================
       ФОТОГРАФІЇ
    ========================================= */

    const renderImages = () => (

        <div className="rounded-2xl border border-border bg-surface p-4">

            <SectionTitle icon={Images}>
                Фотографії оголошення ({images.length})
            </SectionTitle>

            {images.length > 0 ? (

                <ListingImageGallery
                    images={listing.images}
                />

            ) : (

                <EmptySection icon={ImageOff}>
                    До оголошення не додано фотографій.
                </EmptySection>

            )}

        </div>

    );

    /* =========================================
       ВІДЕООГЛЯД
    ========================================= */
const renderVideo = () => (
    <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">

        <FacebookVideo
            video={listing.realEstate?.video}
            listingId={listing.id}
            standalone={true}
        />

    </div>
);
    /* =========================================
       ОСНОВНИЙ JSX МОДАЛЬНОГО ВІКНА
    ========================================= */

    return createPortal(

        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-overlay/60 p-2 backdrop-blur-sm sm:p-6"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >

            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="admin-listing-details-title"
                onKeyDown={handleKeyDown}
                className="flex h-[94dvh] min-h-0 w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-elevated shadow-elevated sm:h-[88dvh] sm:rounded-3xl"
            >

                {/* ============================= */}
                {/* ШАПКА */}
                {/* ============================= */}

                <div className="shrink-0 bg-gradient-to-b from-muted to-surface px-4 pb-4 pt-4 sm:px-6 sm:pt-5">

                    <div className="flex items-center justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:h-11 sm:w-11">

                                <ClipboardList
                                    className="h-5 w-5"
                                    strokeWidth={1.8}
                                />

                            </div>

                            <div className="min-w-0">

                                <h3
                                    id="admin-listing-details-title"
                                    className="text-xs font-medium text-tertiary sm:text-sm"
                                >
                                    Деталі оголошення
                                </h3>

                                <h2
                                    title={listing.title || "Без назви"}
                                    className="mt-1 line-clamp-2 break-words text-lg font-semibold leading-snug text-primary sm:text-xl"
                                >
                                    {listing.title || "Без назви"}
                                </h2>

                            </div>

                        </div>

                        <button
                            ref={closeButtonRef}
                            type="button"
                            onClick={onClose}
                            aria-label="Закрити деталі"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-tertiary transition hover:bg-hover hover:text-primary"
                        >
                            <X
                                className="h-4 w-4"
                                strokeWidth={1.8}
                            />
                        </button>

                    </div>

                    {/* Статус, тип та перегляди */}

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">

                        <span className={`rounded-md border px-2 py-1 text-[10px] font-medium sm:text-xs ${statusData.className}`}>
                            {statusData.label}
                        </span>

                        <span className="rounded-md bg-accent-soft px-2 py-1 text-[10px] font-medium text-accent sm:text-xs">
                            {listing.type || "Тип не вказано"}
                        </span>

                        {isPartner && (

                            <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 dark:bg-violet-500/15 px-2 py-1 text-[10px] font-medium text-violet-700 dark:text-violet-300 sm:text-xs">

                                <ShieldCheck className="h-3 w-3" />

                                {partnerLabel === "Партнерське"
                                    ? partnerLabel
                                    : `Партнерське · ${partnerLabel}`}

                            </span>

                        )}

                        <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-tertiary sm:text-xs">

                            <Eye className="h-3.5 w-3.5 text-tertiary" />

                            {Number(listing.views ?? 0)} переглядів

                        </span>

                    </div>

                </div>


                {/* ============================= */}
                {/* ВКЛАДКИ */}
                {/* ============================= */}

                <nav
                    aria-label="Розділи оголошення"
                    className="shrink-0 overflow-x-auto managed-listing-scroll border-y border-border bg-surface px-3 sm:px-6"
                >

                    <div className="flex min-w-max items-center gap-1 sm:gap-3">

                        {tabs.map((tab) => {

                            const Icon = tab.icon;

                            const active =
                                activeTab === tab.key;

                            return (

                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() =>
                                        setActiveTab(tab.key)
                                    }
                                    aria-pressed={active}
                                    className={`relative flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-3 text-xs font-medium transition sm:gap-2 sm:px-3 sm:py-3.5 sm:text-sm ${active
                                        ? "border-accent text-accent"
                                        : "border-transparent text-tertiary hover:text-primary"
                                        }`}
                                >

                                    <Icon
                                        className="h-4 w-4 shrink-0"
                                        strokeWidth={1.8}
                                    />

                                    {tab.label}

                                    {tab.count !== undefined && (

                                        <span className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${active
                                            ? "bg-accent-soft text-accent"
                                            : "bg-muted text-tertiary"
                                            }`}>
                                            {tab.count}
                                        </span>

                                    )}

                                </button>

                            );
                        })}

                    </div>

                </nav>


                {/* ============================= */}
                {/* КОНТЕНТ */}
                {/* ============================= */}

                <div
                    ref={contentRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain managed-listing-scroll bg-muted/80 p-3 sm:p-5"
                >

                    {activeTab === "general" &&
                        renderGeneral()}

                    {activeTab === "specifications" &&
                        isPartner &&
                        renderSpecifications()}

                    {activeTab === "contacts" &&
                        renderContacts()}

                    {activeTab === "images" &&
                        renderImages()}
                    {activeTab === "video" &&
                        hasRealEstateVideo &&
                        renderVideo()}
                </div>


                {/* ============================= */}
                {/* АДМІНІСТРАТИВНІ ДІЇ */}
                {/* ============================= */}

                <div className="shrink-0 border-t border-border bg-surface px-4 pb-4 pt-3 sm:px-6">

                    <p className="mb-1 text-xs font-medium text-tertiary">
                        Керування оголошенням
                    </p>

                    {children}

                </div>

            </div>

        </div>,

        document.body

    );
};

export default AdminListingDetailsModal;