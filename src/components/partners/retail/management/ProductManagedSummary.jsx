import {
    ShoppingBag,
    PackageCheck,
    Package,
} from "lucide-react";


const formatPrice = (cents) => {

    if (
        !Number.isSafeInteger(cents) ||
        cents <= 0
    ) {
        return "Ціна не вказана";
    }

    return `${new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(cents / 100)} грн`;
};


const ProductManagedSummary = ({
    listing,
    variant = "card",
}) => {

    if (
        listing?.listingKind !== "partner" ||
        listing?.partnerType !== "retail"
    ) {
        return null;
    }


    const product = listing.product || {};

    const isTable = variant === "table";


    // =====================================
    // РОЗРАХУНОК ЦІНИ
    // =====================================

    const retailPriceCents =
        product.retailPriceCents;

    const discountPercent =
        product.discountPercent;


    const validRetailPrice =
        Number.isSafeInteger(retailPriceCents) &&
        retailPriceCents > 0;


    const calculatedPrice =
        validRetailPrice &&
        Number.isInteger(discountPercent) &&
        discountPercent > 0 &&
        discountPercent < 100

            ? Math.round(
                retailPriceCents *
                (100 - discountPercent) / 100
            )

            : null;


    const hasDiscount =
        calculatedPrice !== null &&
        calculatedPrice > 0 &&
        calculatedPrice < retailPriceCents;


    const finalPriceCents = hasDiscount

        ? calculatedPrice

        : retailPriceCents;


    const hasWholesalePrice =
        Number.isSafeInteger(
            product.wholesalePriceCents
        ) &&
        product.wholesalePriceCents > 0;


    // =====================================
    // КАТЕГОРІЯ ТА СТАН ТОВАРУ
    // =====================================

    const categoryName =
        typeof product.categoryName === "string" &&
        product.categoryName.trim()

            ? product.categoryName.trim()

            : "Товар";


    const condition =
        product.condition === "new"

            ? "Новий товар"

            : product.condition === "used"

                ? "Вживаний товар"

                : null;


    const ConditionIcon =
        product.condition === "new"
            ? PackageCheck
            : Package;


    return (

        <div className="min-w-0 space-y-1.5">

            {/* Категорія товару */}

            <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">

                <ShoppingBag
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.8}
                />

                <span
                    className="truncate"
                    title={categoryName}
                >
                    {categoryName}
                </span>

            </div>


            {/* Роздрібна ціна */}

            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">

                <span className={`break-words font-semibold text-[#2861ed] ${
                    isTable
                        ? "text-sm"
                        : "text-lg"
                }`}>

                    {formatPrice(finalPriceCents)}

                </span>


                {/* Стара ціна */}

                {hasDiscount && (

                    <>

                        <span className="text-xs text-slate-400 line-through">

                            {formatPrice(
                                retailPriceCents
                            )}

                        </span>


                        <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-600">

                            -{discountPercent}%

                        </span>

                    </>

                )}

            </div>


            {/* Оптова ціна */}

            {hasWholesalePrice && (

                <div className="flex flex-wrap items-baseline gap-1.5 text-xs">

                    <span className="text-slate-500">
                        Опт:
                    </span>

                    <span className="font-medium text-slate-700">

                        {formatPrice(
                            product.wholesalePriceCents
                        )}

                    </span>

                </div>

            )}


            {/* Стан товару */}

            {condition && (

                <div className="flex items-center gap-1.5 text-xs text-slate-500">

                    <ConditionIcon
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={1.8}
                    />

                    {condition}

                </div>

            )}

        </div>
    );
};

export default ProductManagedSummary;