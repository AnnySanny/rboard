import ServicesList from "./ServicesList";
import ServicesGrid from "./ServicesGrid";
import ServicesIconGrid from "./ServicesIconGrid";

const SERVICE_COMPONENTS = {
    list: ServicesList,
    cards: ServicesGrid,
    icons: ServicesIconGrid,
};

export default function PortfolioServicesDisplay({
    data,
    controls = null,
}) {

    const items = controls
        ? data?.items || []
        : (data?.items || []).filter(
            (item) =>
                item.visible === true &&
                item.name?.trim()
        );

    const Component =
        SERVICE_COMPONENTS[data?.layout] ||
        ServicesGrid;

    if (!items.length) {

        return (
            <div className="rounded-2xl border border-dashed border-border-strong bg-muted p-6 text-center">

                <p className="text-sm text-tertiary">

                    Послуги поки не додані.

                </p>

            </div>
        );

    }

    return (
        <Component
            items={items}
            controls={controls}
        />
    );
}