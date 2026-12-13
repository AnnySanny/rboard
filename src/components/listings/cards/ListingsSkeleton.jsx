import ListingCardSkeleton from "./ListingCardSkeleton";

const ListingsSkeleton = ({
    viewMode = "grid",
    compact = false,
    count = 6,
}) => {
    return (
        <section
            role="status"
            className={
                compact
                    ? `
                        grid grid-cols-1 gap-3
                        sm:grid-cols-2 sm:gap-4
                        lg:grid-cols-3 xl:grid-cols-4
                    `
                    : `
                        mt-7 grid gap-5
                        ${viewMode === "grid"
                            ? "grid-cols-1 md:grid-cols-2"
                            : "grid-cols-1"
                        }
                    `
            }
        >
            <span className="sr-only">
                Завантаження оголошень
            </span>

            {Array.from(
                { length: count },
                (_, index) => (
                    <ListingCardSkeleton
                        key={index}
                        viewMode={viewMode}
                        compact={compact}
                    />
                )
            )}
        </section>
    );
};

export default ListingsSkeleton;