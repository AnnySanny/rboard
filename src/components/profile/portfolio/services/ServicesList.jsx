import PortfolioServiceEditorItem from "./PortfolioServiceEditorItem";

export default function ServicesList({
    items,
    controls,
}) {
    const gridClass =
        items.length > 5
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            : items.length > 3
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1";

    return (
        <div className={`grid min-w-0 gap-2 ${gridClass}`}>

            {items.map((item, index) => (

                <PortfolioServiceEditorItem
                    key={item.id}
                    item={item}
                    index={index}
                    total={items.length}
                    layout="list"
                    controls={controls}
                />

            ))}

        </div>
    );
}