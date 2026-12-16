import {
    Copy,
    Settings2,
} from "lucide-react";

import useProductCopy from "../../../../hooks/useProductCopy";


const ProductManagedActions = ({
    listing,
    deleting = false,
    compact = true,
}) => {

    const {
        copyUid,
        hasSavedCopyFields,
        handleCopyProduct,
        handleCopySettings,
    } = useProductCopy({
        listing,
        deleting,
    });


    if (
        !listing ||
        !copyUid ||
        listing.listingKind !== "partner" ||
        listing.partnerType !== "retail"
    ) {
        return null;
    }


    const buttonClass = `inline-flex shrink-0 items-center justify-center border transition disabled:cursor-not-allowed disabled:opacity-50 ${
        compact
            ? "h-8 w-8 rounded-lg"
            : "h-11 w-11 rounded-xl"
    }`;


    return (
        <>

            {/* Налаштування копіювання */}

            {hasSavedCopyFields && (

                <button
                    type="button"
                    onClick={handleCopySettings}
                    disabled={deleting}
                    title="Налаштування копіювання"
                    aria-label="Налаштування копіювання"
                    className={`${buttonClass} border-border bg-muted text-tertiary hover:border-accent-border hover:bg-accent-soft hover:text-accent`}
                >

                    <Settings2
                        className="h-4 w-4"
                        strokeWidth={1.8}
                    />

                </button>

            )}


            {/* Копіювання товару */}

            <button
                type="button"
                onClick={handleCopyProduct}
                disabled={deleting}
                title={
                    hasSavedCopyFields
                        ? "Швидке копіювання товару"
                        : "Копіювати дані товару"
                }
                aria-label="Копіювати дані товару"
                className={`${buttonClass} border-accent-border bg-accent-soft text-accent hover:border-accent hover:bg-accent/20`}
            >

                <Copy
                    className="h-4 w-4"
                    strokeWidth={1.8}
                />

            </button>

        </>
    );
};

export default ProductManagedActions;