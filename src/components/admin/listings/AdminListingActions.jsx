import { FaFacebookF } from "react-icons/fa";
import { Pencil, Trash2, LoaderCircle } from "lucide-react";

const AdminListingActions = ({
    listing,
    isExpired,
    isUpdating,
    isDeleting,
    isExtending,
    shorteningId,

    STATUS_OPTIONS,
    EXTENSION_OPTIONS,
    SHORTEN_OPTIONS,

    handleStatusChange,
    handleExtendListing,
    handleShortenListing,
    handleDeleteListing,

    setFacebookListing,
    navigate,

    idPrefix = "card",
    compact = false,
    tableSection = null,
}) => {
    const isShortening = shorteningId === listing.id;

    const isBusy =
        isUpdating ||
        isDeleting ||
        isExtending ||
        isShortening;
    const isTable = tableSection !== null;

    const showManagement =
        tableSection === null ||
        tableSection === "management";

    const showButtons =
        tableSection === null ||
        tableSection === "buttons";


    const selectClass = `min-w-0 w-full border border-border bg-input font-medium text-secondary outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60 ${compact
        ? "rounded-lg px-2 py-2 text-[11px]"
        : "flex-1 rounded-xl px-4 py-3 text-sm"
        }`;

    const buttonClass = `inline-flex shrink-0 items-center justify-center border border-accent-border bg-accent-soft text-accent transition hover:border-accent hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-50 ${compact
        ? "h-8 w-8 rounded-lg"
        : "h-11 w-11 rounded-xl"
        }`;

    return (
        <div className={
            isTable
                ? "min-w-0"
                : `mt-auto border-t border-border ${compact ? "pt-2.5" : "pt-5"
                }`
        }>

            {showManagement && (
                <label
                    htmlFor={`${idPrefix}-status-${listing.id}`}
                    className={
                        compact || isTable
                            ? "sr-only"
                            : "mb-2 block text-sm font-semibold text-secondary"
                    }
                >
                    Змінити статус
                </label>
            )}

            <div className={
                tableSection === "buttons"
                    ? "flex items-center justify-end"
                    : tableSection === "management"
                        ? "inline-grid w-max grid-cols-2 items-center gap-1.5"
                        : compact
                            ? "grid grid-cols-3 gap-1.5"
                            : "flex flex-col gap-3 sm:flex-row"
            }>
                {showManagement && (
                    <>
                        {/* Зміна статусу */}

                        <select
                            id={`${idPrefix}-status-${listing.id}`}
                            value={listing.status || "pending"}
                            disabled={isBusy}
                            onChange={(event) =>
                                handleStatusChange(
                                    listing,
                                    event.target.value
                                )
                            }
                            className={`${selectClass} ${tableSection === "management"
                                ? "col-span-2"
                                : ""
                                }`}
                        >
                            {STATUS_OPTIONS
                                .filter(
                                    (status) =>
                                        status.value !== "expired" ||
                                        listing.status === "expired"
                                )
                                .map((status) => (
                                    <option
                                        key={status.value}
                                        value={status.value}
                                        disabled={status.value === "expired"}
                                    >
                                        {status.label}
                                    </option>
                                ))}
                        </select>

                        {/* Продовження терміну */}

                        <select
                            value=""
                            aria-label="Продовжити термін"
                            disabled={
                                isBusy ||
                                (
                                    listing.status !== "approved" &&
                                    listing.status !== "expired"
                                )
                            }
                            onChange={(event) => {
                                const value = event.target.value;

                                if (!value) return;

                                handleExtendListing(listing, value);
                            }}
                            className={selectClass}
                        >
                            <option value="">
                                {isExtending
                                    ? "Оновлення..."
                                    : compact
                                        ? "+ Термін"
                                        : "Продовжити термін"}
                            </option>

                            {EXTENSION_OPTIONS.map((option) => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        {/* Скорочення терміну */}

                        <select
                            value=""
                            aria-label="Скоротити термін"
                            disabled={
                                isBusy ||
                                listing.status !== "approved" ||
                                isExpired
                            }
                            onChange={(event) => {
                                const value = event.target.value;

                                if (!value) return;

                                handleShortenListing(listing, value);
                            }}
                            className={selectClass}
                        >
                            <option value="">
                                {isShortening
                                    ? "Оновлення..."
                                    : compact
                                        ? "− Термін"
                                        : "Скоротити термін"}
                            </option>

                            {SHORTEN_OPTIONS.map((option) => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </>
                )}

                {showButtons && (
                    <div className={`flex shrink-0 items-center gap-1.5 ${isTable
                        ? "justify-end"
                        : compact
                            ? "col-span-3 justify-end pt-1"
                            : ""
                        }`}>

                        {/* Facebook */}

                        {listing.status === "approved" && !isExpired && (
                            <button
                                type="button"
                                onClick={() =>
                                    setFacebookListing(listing)
                                }
                                disabled={isBusy}
                                className={buttonClass}
                                title="Створити допис для Facebook"
                                aria-label="Створити допис для Facebook"
                            >
                                <FaFacebookF size={17} />
                            </button>
                        )}

                        {/* Редагування */}

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    listing.listingKind === "partner" &&
                                        listing.partnerType === "real_estate"
                                        ? `/dashboard/listings/${listing.id}/edit/real-estate`

                                        : listing.listingKind === "partner" &&
                                            listing.partnerType === "retail"
                                            ? `/dashboard/listings/${listing.id}/edit/retail`

                                            : `/dashboard/listings/${listing.id}/edit`
                                )
                            }
                            disabled={isBusy}
                            className={buttonClass}
                            title="Редагувати оголошення"
                            aria-label="Редагувати оголошення"
                        >
                            <Pencil
                                className="h-4 w-4"
                                strokeWidth={1.8}
                            />
                        </button>

                        {/* Видалення */}

                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                                handleDeleteListing(listing)
                            }
                            className={`inline-flex shrink-0 items-center justify-center border border-danger-border bg-danger-soft text-danger transition hover:border-danger hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-50 ${compact
                                ? "h-8 w-8 rounded-lg"
                                : "h-11 w-11 rounded-xl"
                                }`}
                            title="Видалити оголошення"
                            aria-label="Видалити оголошення"
                        >
                            {isDeleting ? (
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                            ) : (
                                <Trash2
                                    className="h-4 w-4"
                                    strokeWidth={1.8}
                                />
                            )}
                        </button>

                    </div>
                )}
            </div>


            {showManagement && isUpdating && (
                <p className="mt-3 text-sm font-medium text-accent">
                    Оновлення статусу...
                </p>
            )
            }

        </div >
    );
};

export default AdminListingActions;