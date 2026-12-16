import {
    collection,
    getDocs,
    query,
    where,
} from "firebase/firestore";

import { db } from "../../firebase";

import {
    readPartnerRosterCache,
    savePartnerRosterCache,
} from "../cache/homeListingsCache";

import {
    mapListingDocument,
} from "./listingMapper";

export const createPartnerListingsService = ({
    requestVersionRef,
    buildListingsQuery,
    maxBatchSize = 3,
}) => {

    // Отримання списку партнерів
    const getPartnerUids = async (version) => {
        const cache = readPartnerRosterCache();

        if (cache !== null) {
            return cache;
        }

        const snapshot = await getDocs(
            query(
                collection(db, "publicProfiles"),
                where("partner", "==", true)
            )
        );

        if (
            version !== requestVersionRef.current
        ) {
            return null;
        }

        const uids = snapshot.docs.map(
            (document) => document.id
        );

        savePartnerRosterCache(uids);

        return uids;
    };

    // Завантаження партнерських оголошень
    const fetchPartnerListings = async (
        count,
        version,
        previousRotation,
        rosterRequest = null
    ) => {
        let rotation = previousRotation;

        if (!rotation) {
            const rosterResult = rosterRequest
                ? await rosterRequest
                : {
                    ok: true,
                    uids: await getPartnerUids(version),
                };

            if (
                version !== requestVersionRef.current
            ) {
                return null;
            }

            if (!rosterResult.ok) {
                throw rosterResult.error;
            }

            const uids = rosterResult.uids;

            if (!uids) {
                return null;
            }

            rotation = {
                uids,

                nextIndex:
                    uids.length > 0
                        ? Math.floor(
                            Math.random() * uids.length
                        )
                        : 0,

                cursors: new Map(),

                exhausted: new Set(),
            };
        }

        const uids = rotation.uids;

        let nextIndex = rotation.nextIndex;

        const cursors = new Map(
            rotation.cursors
        );

        const exhausted = new Set(
            rotation.exhausted
        );

        const receivedListings = [];

        while (
            receivedListings.length < count &&
            exhausted.size < uids.length
        ) {
            if (
                version !== requestVersionRef.current
            ) {
                return null;
            }

            // Визначаємо кількість паралельних запитів
            const batchSize = Math.min(
                count - receivedListings.length,
                uids.length - exhausted.size,
                maxBatchSize
            );

            const partnerBatch = [];

            // Формуємо групу зі збереженням ротації
            while (
                partnerBatch.length < batchSize
            ) {
                const partnerUid = uids[nextIndex];

                nextIndex =
                    (nextIndex + 1) % uids.length;

                if (exhausted.has(partnerUid)) {
                    continue;
                }

                partnerBatch.push(partnerUid);
            }

            // Паралельне завантаження оголошень
            const results = await Promise.all(
                partnerBatch.map(async (partnerUid) => {
                    const cursor =
                        cursors.get(partnerUid) || null;

                    const snapshot = await getDocs(
                        buildListingsQuery(
                            cursor,
                            1,
                            "partner",
                            partnerUid
                        )
                    );

                    return {
                        partnerUid,
                        snapshot,
                    };
                })
            );

            if (
                version !== requestVersionRef.current
            ) {
                return null;
            }

            // Обробляємо результати в порядку ротації
            for (
                const { partnerUid, snapshot }
                of results
            ) {
                if (snapshot.empty) {
                    exhausted.add(partnerUid);
                    continue;
                }

                const listingDocument =
                    snapshot.docs[0];

                cursors.set(
                    partnerUid,
                    listingDocument
                );

                receivedListings.push(
                    mapListingDocument(
                        listingDocument
                    )
                );
            }
        }

        return {
            listings: receivedListings,

            hasMore:
                exhausted.size < uids.length,

            rotation: {
                uids,
                nextIndex,
                cursors,
                exhausted,
            },
        };
    };

    return {
        getPartnerUids,
        fetchPartnerListings,
    };
};