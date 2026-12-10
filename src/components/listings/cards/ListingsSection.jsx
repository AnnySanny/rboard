import ListingCard from "./ListingCard";
import RealEstateCard from "../../partners/realEstate/cards/RealEstateCard";
import ProductCard from "../../partners/retail/cards/ProductCard";
import { useContest } from "../../../context/ContestContext";
import { Fragment } from "react";
const ListingsSection = ({
  listings,
  viewMode,
  onListingClick,
  compact = false,
  canSeeFavorites = false,
  showFavoriteItem = false,
  showEndItem = false,
  hasMoreListings = false,
}) => {
  const {
    canCollectBoots,
    hasFound,
    claimItem,
    claimingBootId,
  } = useContest();
  const showSectionItem =
    showEndItem &&
    canCollectBoots &&
    !hasFound("n6v9k4r2m8");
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

          {canCollectBoots && !hasFound("u5m7c1q8n4") && (
            <button
              type="button"
              disabled={Boolean(claimingBootId)}
              onClick={() => claimItem("u5m7c1q8n4")}
              aria-label="Забрати чобіток"
              className="h-12 w-12 shrink-0 cursor-pointer transition-transform hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-14 sm:w-14"
            >
              <img
                src="/images/contest-boot.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain"
              />
            </button>
          )}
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
      {listings.map((listing, index) => {
        const isRealEstatePartner =
          listing.listingKind === "partner" &&
          listing.partnerType === "real_estate";

        const isRetailPartner =
          listing.listingKind === "partner" &&
          listing.partnerType === "retail";

        const card = isRealEstatePartner ? (
          <div className="min-w-0">
            <RealEstateCard
              listing={listing}
              onClick={() => onListingClick(listing)}
              canSeeFavorites={canSeeFavorites}
            />
          </div>
        ) : isRetailPartner ? (
          <div className="min-w-0">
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
            listing={listing}
            viewMode={viewMode}
            compact={compact}
            onClick={() => onListingClick(listing)}
            canSeeFavorites={canSeeFavorites}
          />
        );

        return (
          <Fragment key={listing.id}>

            {showFavoriteItem && index === 0 ? (
              <div className="relative grid min-w-0">
                {card}

                {canCollectBoots && !hasFound("g4n7p2v8k6") && (
                  <button
                    type="button"
                    disabled={Boolean(claimingBootId)}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      claimItem("g4n7p2v8k6");
                    }}
                    aria-label="Забрати чобіток"
                    className="absolute right-2 top-2 z-30 h-14 w-14 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-20 sm:w-20"
                  >
                    <img
                      src="/images/contest-boot.png"
                      alt=""
                      draggable={false}
                      className="h-full w-full object-contain drop-shadow-lg"
                    />
                  </button>
                )}
              </div>
            ) : (
              card
            )}

            {showSectionItem &&
              (index + 1) % 10 === 0 &&
              (index + 1 < listings.length || hasMoreListings) && (
                <div className="col-span-full flex items-center gap-3 py-3 sm:gap-5">
                  <div className="h-px flex-1 bg-blue-200" />

                  <span className="shrink-0 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-600 sm:text-sm">
                    Чобіток нижче ↓
                  </span>

                  <div className="h-px flex-1 bg-blue-200" />
                </div>
              )}

          </Fragment>
        );
      })}
      {showSectionItem && !hasMoreListings && (
        <div className="col-span-full flex flex-col items-center justify-center gap-3 rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 px-4 py-8 shadow-sm sm:py-12">

          <h3 className="text-center text-xl font-black text-slate-950 sm:text-2xl">
            Ти все-таки мене знайшов!
          </h3>

          <p className="text-center text-sm text-slate-500">
            Довгенько довелося шукати, правда? 😄
          </p>

          <button
            type="button"
            disabled={Boolean(claimingBootId)}
            onClick={() => claimItem("n6v9k4r2m8")}
            aria-label="Забрати чобіток"
            className="mt-3 h-32 w-32 cursor-pointer touch-manipulation transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-44 sm:w-44"
          >
            <img
              src="/images/contest-boot.png"
              alt=""
              draggable={false}
              className="h-full w-full object-contain drop-shadow-lg"
            />
          </button>

        </div>
      )}
    </section>
  );
};


export default ListingsSection;