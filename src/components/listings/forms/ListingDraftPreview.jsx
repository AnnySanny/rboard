import { useState } from "react";

import {
    LayoutGrid,
    FileText,
} from "lucide-react";

import ListingCard from "../cards/ListingCard";

import ListingDetailsModal from "../details/ListingDetailsModal";


// =========================================
// РЕЖИМИ ПЕРЕГЛЯДУ
// =========================================

const PREVIEW_MODES = [
    {
        id: "card",
        label: "Картка",
        icon: LayoutGrid,
    },
    {
        id: "details",
        label: "Деталі",
        icon: FileText,
    },
];


// =========================================
// ПОПЕРЕДНІЙ ПЕРЕГЛЯД
// =========================================

export default function ListingDraftPreview({
    form,
    images = [],
    isAuthenticated = false,
    hidePhone = false,
    userProfile = null,
}) {

    const [previewMode, setPreviewMode] =
        useState("card");

    const [createdAt] =
        useState(() => new Date());


    // Формування даних оголошення

    const listing = {

        title:
            form.title.trim() ||
            "Назва вашого оголошення",

        description:
            form.comment.trim(),

        category:
            form.type || "Інше",

        location: [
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


    return (
        <div className="min-w-0 space-y-6">

            {/* Перемикач режимів */}

            <div className="flex justify-center">

                <div
                    role="group"
                    aria-label="Режим перегляду оголошення"
                    className="inline-flex w-full items-center
                        gap-1 rounded-2xl border border-border
                        bg-muted p-1 sm:w-auto"
                >

                    {PREVIEW_MODES.map((item) => {

                        const Icon = item.icon;

                        const active =
                            previewMode === item.id;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                    setPreviewMode(item.id)
                                }
                                className={`
                                    flex flex-1 items-center
                                    justify-center gap-2
                                    whitespace-nowrap rounded-xl
                                    px-4 py-2.5 text-sm
                                    font-semibold transition-all
                                    duration-200
                                    sm:flex-none sm:px-6
                                    ${
                                        active
                                            ? "bg-brand text-on-brand shadow-sm"
                                            : "text-secondary hover:bg-hover hover:text-primary"
                                    }
                                `}
                            >

                                <Icon
                                    size={17}
                                    strokeWidth={1.9}
                                />

                                {item.label}

                            </button>
                        );
                    })}

                </div>

            </div>


            {/* Картка оголошення */}

            {previewMode === "card" && (

                <div className="mx-auto w-full max-w-[380px]">

                    <ListingCard
                        listing={listing}
                        viewMode="grid"
                        preview
                    />

                </div>

            )}


            {/* Деталі оголошення */}

            {previewMode === "details" && (

                <div className="min-w-0">

                    <ListingDetailsModal
                        listing={listing}
                        preview
                        previewProfile={userProfile}
                    />

                </div>

            )}

        </div>
    );
}