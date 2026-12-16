import {
    ShoppingBag,
    Tag,
    ListChecks,
    Truck,
    Store,
    MapPin,
    Package,
    Mail,
    Link2,
    ExternalLink,
} from "lucide-react";

const DELIVERY_OPTIONS = [
    {
        key: "pickup",
        label: "Самовивіз",
        Icon: Store,
    },
    {
        key: "localDelivery",
        label: "Доставка по району",
        Icon: MapPin,
    },
    {
        key: "ukraineDelivery",
        label: "Доставка по Україні",
        Icon: Truck,
    },
    {
        key: "novaPoshta",
        label: "Нова пошта",
        Icon: Package,
    },
    {
        key: "ukrposhta",
        label: "Укрпошта",
        Icon: Mail,
    },
];

const formatPrice = (cents) => {
    if (
        !Number.isSafeInteger(cents) ||
        cents <= 0
    ) {
        return "Не вказано";
    }

    return `${new Intl.NumberFormat("uk-UA", {
        maximumFractionDigits: 2,
    }).format(cents / 100)} грн`;
};

function InfoItem({ label, value }) {
    return (
        <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-tertiary">
                {label}
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-primary">
                {value || "Не вказано"}
            </p>
        </div>
    );
}

export default function ProductListingDetails({
    listing,
}) {
    if (
        listing?.listingKind !== "partner" ||
        listing?.partnerType !== "retail" ||
        !listing?.product
    ) {
        return null;
    }

    const product = listing.product;
    const orderUrl = (() => {
        try {
            const url = new URL(product.orderUrl || "");

            return ["https:", "http:"].includes(url.protocol) &&
                url.hostname &&
                !url.username &&
                !url.password
                ? url.href
                : null;

        } catch {
            return null;
        }
    })();
    const retailPriceCents =
        product.retailPriceCents;

    const discountPercent =
        product.discountPercent;

    const discountedPriceCents =
        Number.isSafeInteger(retailPriceCents) &&
            retailPriceCents > 0 &&
            Number.isInteger(discountPercent) &&
            discountPercent > 0 &&
            discountPercent < 100
            ? Math.round(
                retailPriceCents *
                (100 - discountPercent) / 100
            )
            : null;

    const hasDiscount =
        discountedPriceCents !== null &&
        discountedPriceCents > 0 &&
        discountedPriceCents < retailPriceCents;

    const finalPriceCents = hasDiscount
        ? discountedPriceCents
        : retailPriceCents;

    const hasWholesalePrice =
        Number.isSafeInteger(
            product.wholesalePriceCents
        ) &&
        product.wholesalePriceCents > 0;

    const condition =
        product.condition === "new"
            ? "Новий"
            : product.condition === "used"
                ? "Вживаний"
                : null;

    const attributes =
        Array.isArray(product.attributes)
            ? product.attributes.filter(
                (item) =>
                    typeof item?.name === "string" &&
                    typeof item?.value === "string"
            )
            : [];

    const deliveryMethods =
        DELIVERY_OPTIONS.filter(
            (item) =>
                product.delivery?.[item.key] === true
        );

    return (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">

            {/* Заголовок випадаючого блоку */}

            <div className="flex items-center gap-3 p-3 sm:p-4">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

                    <ShoppingBag
                        size={21}
                        strokeWidth={1.9}
                    />

                </div>

                <div className="min-w-0 flex-1">

                    <p className="text-sm font-bold text-primary">
                        Додаткова інформація про товари
                    </p>

                    <p className="mt-0.5 text-xs text-tertiary">
                        Ціни, характеристики, доставка та посилання
                    </p>

                </div>

                {hasDiscount && (
                    <span className="hidden items-center gap-1 rounded-full bg-danger-soft px-2.5 py-1 text-xs font-bold text-danger sm:inline-flex">

                        <Tag size={13} />

                        Акція

                    </span>
                )}

</div>

            {/* Вміст випадаючого блоку */}

            <div className="space-y-4 border-t border-border bg-muted/50 p-3 sm:p-4">

                {/* Категорія та стан */}

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">

                    <InfoItem
                        label="Категорія товару"
                        value={
                            typeof product.categoryName === "string"
                                ? product.categoryName
                                : ""
                        }
                    />

                    <InfoItem
                        label="Стан товару"
                        value={condition}
                    />

                    <InfoItem
                        label="Валюта"
                        value="Гривня (UAH)"
                    />

                </div>

                {/* Ціни */}

                <div className={`grid gap-3 ${hasWholesalePrice
                    ? "grid-cols-2"
                    : "grid-cols-1 sm:max-w-sm"
                    }`}>

                    <div className={`min-w-0 rounded-xl border bg-surface p-3 sm:p-4 ${hasDiscount
                        ? "border-danger-border"
                        : "border-border"
                        }`}>

                        <p className="text-xs font-semibold text-tertiary">
                            Роздрібна ціна
                        </p>

                        <p className={`mt-1 break-words text-lg font-black sm:text-2xl ${hasDiscount
                            ? "text-danger"
                            : "text-primary"
                            }`}>

                            {formatPrice(finalPriceCents)}

                        </p>

                        {hasDiscount && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">

                                <span className="text-xs font-medium text-tertiary line-through sm:text-sm">

                                    {formatPrice(
                                        retailPriceCents
                                    )}

                                </span>

                                <span className="rounded-lg bg-danger-soft px-2 py-1 text-xs font-bold text-danger">

                                    -{discountPercent}%

                                </span>

                            </div>
                        )}

                    </div>

                    {hasWholesalePrice && (
                        <div className="min-w-0 rounded-xl border border-accent-border bg-surface p-3 sm:p-4">

                            <p className="text-xs font-semibold text-tertiary">
                                Оптова ціна
                            </p>

                            <p className="mt-1 break-words text-lg font-black text-accent sm:text-2xl">

                                {formatPrice(
                                    product.wholesalePriceCents
                                )}

                            </p>

                        </div>
                    )}

                </div>
                {/* Посилання для замовлення */}

                {orderUrl && (
                    <div className="min-w-0">

                        <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-tertiary">

                            <Link2
                                size={17}
                                className="text-accent"
                            />

                            Посилання для замовлення

                        </h3>

                        <a
                            href={orderUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            title={orderUrl}
                            className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs font-medium text-accent transition hover:border-accent hover:bg-accent-soft sm:text-sm"
                        >

                            <span className="min-w-0 flex-1 break-all">
                                {orderUrl}
                            </span>

                            <ExternalLink
                                size={16}
                                className="shrink-0"
                            />

                        </a>

                    </div>
                )}
                {/* Характеристики */}

                {attributes.length > 0 && (
                    <div>

                        <div className="mb-3 flex items-center justify-between gap-2">

                            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-tertiary">

                                <ListChecks
                                    size={17}
                                    className="text-accent"
                                />

                                Характеристики

                            </h3>

                            <span className="text-xs font-semibold text-tertiary">

                                {attributes.length}

                            </span>

                        </div>

                        <div className="overflow-hidden rounded-xl border border-border bg-surface">

                            {attributes.map(
                                (attribute, index) => (
                                    <div
                                        key={index}
                                        className={`grid grid-cols-2 gap-3 px-3 py-3 sm:px-4 ${index % 2 === 0
                                            ? "bg-surface"
                                            : "bg-muted"
                                            }`}
                                    >

                                        <span className="min-w-0 break-words text-sm font-medium text-tertiary">

                                            {attribute.name}

                                        </span>

                                        <span className="min-w-0 break-words text-sm font-semibold text-primary">

                                            {attribute.value}

                                        </span>

                                    </div>
                                )
                            )}

                        </div>

                    </div>
                )}

                {/* Отримання та доставка */}

                <div>

                    <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-tertiary">

                        <Truck
                            size={17}
                            className="text-accent"
                        />

                        Отримання та доставка

                    </h3>

                    {deliveryMethods.length > 0 ? (
                        <div className="flex flex-wrap gap-2">

                            {deliveryMethods.map(
                                ({ key, label, Icon }) => (
                                    <span
                                        key={key}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-accent-border bg-surface px-3 py-2 text-xs font-semibold text-accent"
                                    >

                                        <Icon size={15} />

                                        {label}

                                    </span>
                                )
                            )}

                        </div>
                    ) : (
                        <p className="text-sm text-tertiary">
                            Способи доставки не вказані.
                        </p>
                    )}

                </div>

            </div>

       </div>
    );
}