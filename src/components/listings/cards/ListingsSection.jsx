import ListingCard from "./ListingCard";
import RealEstateCard from "../../partners/realEstate/cards/RealEstateCard";
import ProductCard from "../../partners/retail/cards/ProductCard";
const ListingsSection = ({
  listings,
  viewMode,
  onListingClick,
  compact = false,
  canSeeFavorites = false,
}) => {
  if (!listings.length) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-hover">
            <svg
              className="h-6 w-6 text-tertiary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>

        </div>

        <h2 className="mt-4 text-lg font-bold text-primary">
          Оголошень не знайдено
        </h2>

        <p className="mt-2 text-sm text-tertiary">
          Спробуйте змінити пошуковий запит або вибрати іншу категорію.
        </p>
      </div>
    );
  }

  return (
    <section
      id={compact ? "profile-listings" : "listings"}
      className={
        compact
          ? "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
          : `mt-7 grid gap-5 ${viewMode === "grid"
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1"
          }`
      }
    >
      {listings.map((listing) => {
        const isRealEstatePartner =
          listing.listingKind === "partner" &&
          listing.partnerType === "real_estate";

        const isRetailPartner =
          listing.listingKind === "partner" &&
          listing.partnerType === "retail";

        return isRealEstatePartner ? (
          <div key={listing.id} className="min-w-0">
            <RealEstateCard
              listing={listing}
              onClick={() => onListingClick(listing)}
              canSeeFavorites={canSeeFavorites}
            />
          </div>
        ) : isRetailPartner ? (
          <div key={listing.id} className="min-w-0">
            <ProductCard
              listing={listing}
              viewMode={viewMode}
              compact={compact}
              onClick={() => onListingClick(listing)}
              canSeeFavorites={canSeeFavorites}
            />
          </div>
        ) : (
          <ListingCard
            key={listing.id}
            listing={listing}
            viewMode={viewMode}
            compact={compact}
            onClick={() => onListingClick(listing)}
            canSeeFavorites={canSeeFavorites}
          />
        );
      })}
    </section>
  );
};


export default ListingsSection;