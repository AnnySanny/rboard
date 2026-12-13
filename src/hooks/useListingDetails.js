import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    doc,
    getDoc,
} from "firebase/firestore";

import { db } from "../firebase";

import {
    mapListingDocument,
} from "../utils/listings/listingMapper";

const useListingDetails = ({
    listingId,
    listings,
    isListingActive,
}) => {
    const [directListing, setDirectListing] =
        useState(null);

    const [directListingState, setDirectListingState] =
        useState({
            id: null,
            status: "idle",
        });

    // Використовуємо вже завантажені оголошення
    const selectedListing = useMemo(() => {
        if (!listingId) return null;

        return (
            listings.find(
                (item) => item.id === listingId
            ) ||
            (
                directListing?.id === listingId
                    ? directListing
                    : null
            )
        );
    }, [
        listings,
        listingId,
        directListing,
    ]);

    const listingAlreadyLoaded =
        Boolean(selectedListing);

    // Отримання оголошення за прямим посиланням
    useEffect(() => {
        if (!listingId) {
            setDirectListing(null);

            setDirectListingState({
                id: null,
                status: "idle",
            });

            return;
        }

        if (listingAlreadyLoaded) {
            return;
        }

        let active = true;

        const loadDirectListing = async () => {
            setDirectListingState({
                id: listingId,
                status: "loading",
            });

            try {
                const listingRef = doc(
                    db,
                    "listings",
                    listingId
                );

                const snapshot =
                    await getDoc(listingRef);

                if (!active) return;

                if (!snapshot.exists()) {
                    setDirectListing(null);

                    setDirectListingState({
                        id: listingId,
                        status: "unavailable",
                    });

                    return;
                }

                const data = snapshot.data();

                if (
                    data.status !== "approved" ||
                    !isListingActive(data.expiresAt)
                ) {
                    setDirectListing(null);

                    setDirectListingState({
                        id: listingId,
                        status: "unavailable",
                    });

                    return;
                }

                setDirectListing(
                    mapListingDocument(snapshot)
                );

                setDirectListingState({
                    id: listingId,
                    status: "ready",
                });

            } catch (error) {
                if (!active) return;

                setDirectListingState({
                    id: listingId,
                    status: "error",
                });

                console.error(
                    "Помилка завантаження оголошення:",
                    error
                );
            }
        };

        loadDirectListing();

        return () => {
            active = false;
        };

    }, [
        listingId,
        listingAlreadyLoaded,
        isListingActive,
    ]);

    return {
        selectedListing,
        directListingState,
        setDirectListing,
    };
};

export default useListingDetails;