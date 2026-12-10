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
                    ? "mt-auto border-t border-slate-100 pt-2.5"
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
                        className={`inline-flex items-center justify-center gap-1.5 border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#2861ed] disabled:cursor-not-allowed disabled:opacity-50 ${compact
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
                    className={`${buttonClass} border-blue-200 bg-blue-50 text-blue-600 hover:border-blue-300 hover:bg-blue-100`}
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
                    className={`${buttonClass} border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100`}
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