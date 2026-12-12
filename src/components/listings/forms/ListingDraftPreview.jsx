import { useId, useState } from "react";

import {
    Eye,
    Image,
    X,
} from "lucide-react";

import ListingCard from "../cards/ListingCard";
import ListingDetailsModal from "../details/ListingDetailsModal";

const PREVIEW_ITEMS = [
    {
        key: "card",
        title: "Картка оголошення",
        description: "На головній сторінці",
    },
    {
        key: "details",
        title: "Деталі оголошення",
        description: "Після відкриття",
    },
];


// Мініатюри

const PreviewThumbnail = ({ details = false }) => (

    <span
        aria-hidden="true"
        className="relative flex h-20 w-28 shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card"
    >

        {details ? (

            <>

                <span className="space-y-1.5 border-b border-border bg-accent-soft p-2">

                    <span className="block h-2 w-7 rounded-full bg-accent/40" />

                    <span className="block h-1.5 w-4/5 rounded-full bg-primary/40" />

                </span>

                <span className="flex flex-1 gap-1.5 p-1.5">

                    <span className="flex flex-[2] flex-col gap-1">

                        <span className="h-1 rounded-full bg-tertiary/40" />

                        <span className="h-1 w-4/5 rounded-full bg-tertiary/30" />

                        <span className="flex flex-1 items-center justify-center rounded bg-muted text-accent">

                            <Image size={12} />

                        </span>

                    </span>

                    <span className="flex flex-1 flex-col gap-1 rounded bg-muted p-1">

                        <span className="h-2.5 w-2.5 rounded-full bg-accent/30" />

                        <span className="h-1 rounded-full bg-tertiary/40" />

                        <span className="mt-auto h-2 rounded bg-brand" />

                    </span>

                </span>

            </>

        ) : (

            <>

                <span className="absolute right-0 top-0 h-8 w-8 rounded-bl-full bg-accent-soft" />

                <span className="relative flex h-full flex-col gap-1.5 p-2">

                    <span className="h-2 w-8 rounded-full bg-accent/30" />

                    <span className="h-1.5 w-4/5 rounded-full bg-primary/40" />

                    <span className="h-1 w-full rounded-full bg-tertiary/40" />

                    <span className="h-1 w-3/4 rounded-full bg-tertiary/30" />

                    <span className="mt-auto border-t border-border pt-1.5">

                        <span className="block h-1.5 w-9 rounded-full bg-accent/60" />

                    </span>

                </span>

            </>

        )}

    </span>

);


export default function ListingDraftPreview({
    form,
    images = [],
    isAuthenticated = false,
    hidePhone = false,
    userProfile = null,
}) {

    const previewId = useId();

    const [activePreview, setActivePreview] =
        useState(null);

    const [pinned, setPinned] =
        useState(false);

    const [createdAt] =
        useState(() => new Date());


    // Перетворення даних форми у формат картки

    const listing = {

        title:
            form.title.trim() ||
            "Назва вашого оголошення",

        description:
            form.comment.trim(),

        category:
            form.type || "Інше",

        location:
            [
                form.city?.name,
                form.street.trim(),
            ]
                .filter(Boolean)
                .join(", "),

        city:
            form.city?.name || "",

        street:
            form.street.trim(),

        authorName:
            form.authorName.trim() ||
            "Автор оголошення",

        contact:
            form.contact.trim(),

        contactOriginal:
            form.contact.trim(),

        hidePhone:
            isAuthenticated && hidePhone,

        author: {
            isAuthenticated,
        },

        additionalContacts:
            isAuthenticated
                ? form.additionalContacts
                : {},

        additionalLinks:
            isAuthenticated
                ? form.additionalLinks
                : [],

        images: isAuthenticated
            ? images
                .filter((image) => image.previewUrl)
                .map((image) => ({
                    imageUrl: image.previewUrl,
                }))
            : [],

        createdAt,

        views: 0,
    };


    const closePreview = () => {

        setActivePreview(null);

        setPinned(false);
    };


    const handleHover = (event, key) => {

        if (event.pointerType !== "mouse" || pinned) {
            return;
        }

        setActivePreview(key);
    };


    const handleClick = (key) => {

        if (pinned && activePreview === key) {

            closePreview();

            return;
        }

        setActivePreview(key);

        setPinned(true);
    };


    return (

        <section
            onPointerLeave={() => {

                if (!pinned) {
                    setActivePreview(null);
                }

            }}
            onKeyDown={(event) => {

                if (event.key === "Escape") {
                    closePreview();
                }

            }}
            className="rounded-2xl border border-border bg-muted p-4 sm:p-5"
        >

            {/* Заголовок */}

            <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

                    <Eye size={21} strokeWidth={1.8} />

                </div>

                <div>

                    <h3 className="text-sm font-bold text-primary sm:text-base">

                        Попередній перегляд

                    </h3>

                    <p className="mt-0.5 text-xs text-tertiary">

                        Так виглядатиме ваше оголошення на RBoard.

                    </p>

                </div>

            </div>


            {/* Мініатюри */}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">

                {PREVIEW_ITEMS.map((item) => (

                    <button
                        key={item.key}
                        type="button"
                        onPointerEnter={(event) =>
                            handleHover(event, item.key)
                        }
                        onClick={() =>
                            handleClick(item.key)
                        }
                        aria-expanded={activePreview === item.key}
                        aria-controls={
                            activePreview === item.key
                                ? previewId
                                : undefined
                        }
                        className={`flex min-w-0 flex-col items-center gap-3 rounded-xl border p-3 text-center transition sm:flex-row sm:text-left ${
                            activePreview === item.key
                                ? "border-accent bg-accent-soft"
                                : "border-border bg-surface hover:border-accent-border"
                        }`}
                    >

                        <PreviewThumbnail
                            details={item.key === "details"}
                        />

                        <span className="min-w-0">

                            <span className="block text-xs font-bold text-primary sm:text-sm">

                                {item.title}

                            </span>

                            <span className="mt-1 block text-[11px] leading-4 text-tertiary">

                                {item.description}

                            </span>

                        </span>

                    </button>

                ))}

            </div>

            <p className="mt-3 text-center text-[11px] text-tertiary">

                Наведіть або натисніть для перегляду

            </p>


            {/* Попередній перегляд */}

            {activePreview && (

                <div
                    id={previewId}
                    className="mt-4 rounded-2xl border border-border bg-page p-3 sm:p-4"
                >

                    <div className="mb-3 flex items-center justify-between gap-3">

                        <span className="rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">

                            Попередній перегляд

                        </span>

                        <button
                            type="button"
                            onClick={closePreview}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-tertiary transition hover:bg-danger-soft hover:text-danger"
                            aria-label="Закрити перегляд"
                        >

                            <X size={18} />

                        </button>

                    </div>

                    <div
                        tabIndex={0}
                        aria-label="Область попереднього перегляду"
                        className="listing-modal-scroll max-h-[65vh] overflow-y-auto rounded-xl"
                    >

                        {/* Забороняємо взаємодію з елементами оголошення */}

                        <div inert={true}>

                            {activePreview === "card" ? (

                                <div className="mx-auto max-w-lg p-1">

                                    <ListingCard
                                        listing={listing}
                                        preview
                                    />

                                </div>

                            ) : (

                                <ListingDetailsModal
                                    listing={listing}
                                    preview
                                    previewProfile={userProfile}
                                />

                            )}

                        </div>

                    </div>

                    <p className="mt-3 text-center text-xs text-tertiary">

                        Дані оновлюються відповідно до заповнених полів.

                    </p>

                </div>

            )}

        </section>

    );
}