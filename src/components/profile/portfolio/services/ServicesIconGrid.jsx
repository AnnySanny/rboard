import PortfolioServiceEditorItem from "./PortfolioServiceEditorItem";

export default function ServicesIconGrid({
    items,
    controls,
}) {

    return (
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">

            {items.map((item, index) => (

                <PortfolioServiceEditorItem
                    key={item.id}
                    item={item}
                    index={index}
                    total={items.length}
                    layout="icons"
                    controls={controls}
                />

            ))}

        </div>
    );
}