import {
    useEffect,
    useSyncExternalStore,
} from "react";

import {
    useCurrentUser,
} from "../context/CurrentUserContext";

import {
    getViewerId,
} from "../utils/listings/listingViews";

import {
    subscribeViewedListings,
    getViewedListings,
    queueViewedListingsSync,
} from "../utils/listings/viewedListings";

const useListingViewed = (listingId) => {
    const { currentUser, status } = useCurrentUser();

    const viewerId =
        status === "ready" && currentUser?.uid
            ? `user_${currentUser.uid}`
            : status === "guest"
                ? getViewerId()
                : null;

    useEffect(() => {
        if (!viewerId) return;

        queueViewedListingsSync(viewerId);
    }, [viewerId]);

    return useSyncExternalStore(
        subscribeViewedListings,
        () => getViewedListings(viewerId).has(listingId),
        () => false
    );
};

export default useListingViewed;