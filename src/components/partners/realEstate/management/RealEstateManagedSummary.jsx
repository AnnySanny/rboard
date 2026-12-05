import {
    House,
    Map,
    Ruler,
    Layers,
    Video,
    Building2,
} from "lucide-react";


const PROPERTY_TYPES = {
    house: "Будинок",
    land: "Земельна ділянка",
    commercial: "Комерція",
};


const CURRENCIES = {
    USD: "$",
    UAH: "₴",
    EUR: "€",
};


const formatNumber = (value) =>
    new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(Number(value));


const hasNumericValue = (value) =>
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value));


const SummaryItem = ({
    Icon,
    children,
}) => (

    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500">

        <Icon
            className="h-3.5 w-3.5 shrink-0"
            strokeWidth={1.8}
        />

        <span>{children}</span>

    </span>
);


const RealEstateManagedSummary = ({
    listing,
    variant = "card",
}) => {

    if (
        listing?.listingKind !== "partner" ||
        listing?.partnerType !== "real_estate"
    ) {
        return null;
    }


    const realEstate = listing.realEstate || {};

    const isTable = variant === "table";


    const propertyType =
        PROPERTY_TYPES[realEstate.propertyType] ||
        "Нерухомість";


    const currency =
        CURRENCIES[realEstate.currency] ||
        realEstate.currency ||
        "";


    const price = hasNumericValue(realEstate.price)
        ? `${formatNumber(realEstate.price)} ${currency}`.trim()
        : null;


    const PropertyIcon =
        realEstate.propertyType === "commercial"

            ? Building2

            : realEstate.propertyType === "land"

                ? Map

                : House;


    const hasVideo =
        typeof realEstate.video?.url === "string" &&
        Boolean(realEstate.video.url.trim());


    return (

        <div className="min-w-0 space-y-1.5">

            {/* Тип нерухомості */}

            <div className="flex items-center gap-1.5 text-xs text-slate-500">

                <PropertyIcon
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.8}
                />

                <span className="truncate">
                    {propertyType}
                </span>

            </div>


            {/* Ціна */}

            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">

                <span className={`break-words font-semibold text-[#2861ed] ${
                    isTable
                        ? "text-sm"
                        : "text-lg"
                }`}>

                    {price || "Ціна не вказана"}

                </span>

                {price &&
                    realEstate.priceMode === "per_sotka" && (

                        <span className="text-xs text-slate-500">
                            / сотку
                        </span>

                    )}

            </div>


            {/* Можливість торгу */}

            {realEstate.negotiable === true && (

                <p className="text-xs text-slate-500">
                    Можливий торг
                </p>

            )}


            {/* Основні характеристики */}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">

                {hasNumericValue(realEstate.buildingArea) && (

                    <SummaryItem Icon={Ruler}>

                        {formatNumber(
                            realEstate.buildingArea
                        )} м²

                    </SummaryItem>

                )}


                {hasNumericValue(realEstate.landArea) && (

                    <SummaryItem Icon={Map}>

                        {formatNumber(
                            realEstate.landArea
                        )} соток

                    </SummaryItem>

                )}


                {hasNumericValue(realEstate.floors) && (

                    <SummaryItem Icon={Layers}>

                        {formatNumber(
                            realEstate.floors
                        )} пов.

                    </SummaryItem>

                )}


                {hasVideo && (

                    <SummaryItem Icon={Video}>
                        Відео
                    </SummaryItem>

                )}

            </div>

        </div>
    );
};

export default RealEstateManagedSummary;