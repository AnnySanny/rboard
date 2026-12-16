import {
    initializeApp,
    cert,
    getApps,
} from "firebase-admin/app";

import {
    getFirestore,
    FieldPath,
} from "firebase-admin/firestore";

if (getApps().length === 0) {
    initializeApp({
        credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(
                /\\n/g,
                "\n"
            ),
        }),
    });
}

const db = getFirestore();

const CONTEST_ID = "christmas-2026";
const REFRESH_INTERVAL = 2 * 60 * 60 * 1000;

export default async () => {
    const contestRef = db
        .collection("contests")
        .doc(CONTEST_ID);

    const contestSnapshot = await contestRef.get();

    if (!contestSnapshot.exists) return;

    const contest = contestSnapshot.data();

    const startsAt = contest.startsAt?.toMillis?.();
    const endsAt = contest.endsAt?.toMillis?.();

    const now = Date.now();

    if (
        contest.enabled !== true ||
        !Number.isFinite(startsAt) ||
        !Number.isFinite(endsAt) ||
        endsAt <= startsAt ||
        now < startsAt
    ) {
        return;
    }

    const isFinal = now >= endsAt;

    const slotStart =
        Math.floor(now / REFRESH_INTERVAL) *
        REFRESH_INTERVAL;

    const publicRef = contestRef
        .collection("publicLeaderboard")
        .doc("current");

    const alreadyPublished = (data) =>
        data?.contestEndsAt === endsAt &&
        (
            data.isFinal === true ||
            (!isFinal && data.slotStart >= slotStart)
        );

    const existing = await publicRef.get();

    if (alreadyPublished(existing.data())) return;

    const snapshot = await contestRef
        .collection("leaderboard")
        .orderBy("foundCount", "desc")
        .orderBy("lastFoundAt", "asc")
        .orderBy(FieldPath.documentId(), "asc")
        .get();

    const participants = snapshot.docs.map((document) => {
        const data = document.data();

        return {
            uid: document.id,
            login: data.login || "",
            avatarUrl: data.avatarUrl || "",
            foundCount: data.foundCount || 0,
            lastFoundAt: data.lastFoundAt || null,
        };
    });

    await db.runTransaction(async (transaction) => {
        const current = await transaction.get(publicRef);

        if (alreadyPublished(current.data())) return;

        transaction.set(publicRef, {
            participants,
            updatedAt: Date.now(),
            slotStart,
            contestEndsAt: endsAt,
            nextRefreshAt: isFinal
                ? null
                : slotStart + REFRESH_INTERVAL,
            isFinal,
        });
    });

    console.log(
        `Рейтинг оновлено. Учасників: ${participants.length}`
    );
};

export const config = {
    schedule: "0 */2 * * *",
};