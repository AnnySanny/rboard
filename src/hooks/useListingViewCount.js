import { useSyncExternalStore } from "react";

import {
    subscribeViewedListings,
    getListingViewCount,
} from "../utils/listings/viewedListings";

const useListingViewCount = (listingId, fallback = 0) =>
    useSyncExternalStore(
        subscribeViewedListings,
        () => getListingViewCount(listingId, fallback),
        () => Number(fallback) || 0
    );

export default useListingViewCount;