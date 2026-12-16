import {
    Info,
    Pencil,
    Trash2,
    LoaderCircle,
} from "lucide-react";

import {
    useNavigate,
} from "react-router-dom";

import {
    getUserManagedListingConfig,
    getUserManagedListingEditPath,
} from "../../../utils/listings/userManagedListingConfig";


const UserManagedListingActions = ({
    listing,

    deleting = false,

    onDelete,

    onOpenDetails,

    compact = true,

    variant = "card",

}) => {

    const navigate = useNavigate();


    if (!listing) {
        return null;
    }


    const config =
        getUserManagedListingConfig(listing);

    const editPath =
        getUserManagedListingEditPath(listing);

    const Actions = config.Actions;
    const isRestricted = [
        "partner_paused",
        "partner_terminated",
    ].includes(listing.status);

    const isTable = variant === "table";

    const isModal = variant === "modal";

    const isCard = variant === "card";


    const buttonClass = `inline-flex shrink-0 items-center justify-center border transition disabled:cursor-not-allowed disabled:opacity-50 ${compact
        ? "h-8 w-8 rounded-lg"
        : "h-11 w-11 rounded-xl"
        }`;


    return (

        <div
            className={
                isCard
                    ? "mt-auto border-t border-border pt-2.5"
                    : "min-w-0"
            }
        >

            <div
                className={`flex flex-wrap items-center gap-1.5 ${isTable || isModal
                    ? "justify-end"
                    : ""
                    }`}
            >

                {/* Деталі оголошення */}

                {isCard && (

                    <button
                        type="button"
                        onClick={() =>
                            onOpenDetails?.(listing.id)
                        }
                        disabled={
                            deleting ||
                            !onOpenDetails
                        }
                        title="Деталі оголошення"
                        aria-label="Деталі оголошення"
                        className={`inline-flex items-center justify-center gap-1.5 border border-border bg-muted text-secondary transition hover:border-accent-border hover:bg-accent-soft hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 ${compact
                            ? "h-8 rounded-lg text-xs"
                            : "h-11 rounded-xl text-sm"
                            } ${isTable
                                ? compact
                                    ? "w-8"
                                    : "w-11"
                                : "min-w-[80px] flex-1 px-3"
                            }`}
                    >

                        <Info
                            className="h-4 w-4 shrink-0"
                            strokeWidth={1.8}
                        />

                        {!isTable && (
                            <span className="font-medium">
                                Деталі
                            </span>
                        )}

                    </button>

                )}


                {/* Спеціалізовані кнопки партнера */}

                {Actions && !isRestricted && (

                    <Actions
                        listing={listing}
                        deleting={deleting}
                        compact={compact}
                    />

                )}


                {/* Редагування */}

                <button
                    type="button"
                    onClick={() => {

                        if (editPath) {
                            navigate(editPath);
                        }

                    }}
                    disabled={
                        deleting ||
                        !editPath ||
                        isRestricted
                    }
                    title={
                        isRestricted
                            ? "Оголошення тимчасово обмежене"
                            : editPath
                                ? "Редагувати оголошення"
                                : "Редагування недоступне"
                    }
                    aria-label="Редагувати оголошення"
                    className={`${buttonClass} border-accent-border bg-accent-soft text-accent hover:border-accent hover:bg-accent/20`}
                >

                    <Pencil
                        className="h-4 w-4"
                        strokeWidth={1.8}
                    />

                </button>


                {/* Видалення */}

                <button
                    type="button"
                    onClick={() =>
                        onDelete?.(listing)
                    }
                    disabled={
                        deleting ||
                        !onDelete ||
                        isRestricted
                    }
                    title={
                        isRestricted
                            ? "Видалення тимчасово недоступне"
                            : "Видалити оголошення"
                    }
                    aria-label="Видалити оголошення"
                    className={`${buttonClass} border-danger-border bg-danger-soft text-danger hover:border-danger hover:bg-danger/20`}
                >

                    {deleting ? (

                        <LoaderCircle
                            className="h-4 w-4 animate-spin"
                        />

                    ) : (

                        <Trash2
                            className="h-4 w-4"
                            strokeWidth={1.8}
                        />

                    )}

                </button>

            </div>

        </div>
    );
};

export default UserManagedListingActions;