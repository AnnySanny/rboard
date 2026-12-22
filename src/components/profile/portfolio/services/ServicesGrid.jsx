import PortfolioServiceEditorItem from "./PortfolioServiceEditorItem";

export default function ServicesGrid({
    items,
    controls,
}) {

    return (
        <div className="grid min-w-0 grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-4">

            {items.map((item, index) => (

                <PortfolioServiceEditorItem
                    key={item.id}
                    item={item}
                    index={index}
                    total={items.length}
                    layout="cards"
                    controls={controls}
                />

            ))}

        </div>
    );
}