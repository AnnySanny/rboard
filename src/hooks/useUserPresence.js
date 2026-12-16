import { useEffect, useState } from "react";

import {
    collection,
    onSnapshot,
    query,
    orderBy,
    limit,
} from "firebase/firestore";

import { db } from "../firebase";
import { useCurrentUser } from "../context/CurrentUserContext";

const ONLINE_TIMEOUT = 5 * 60 * 1000;
const CHECK_INTERVAL = 30 * 1000;

export default function useUserPresence(uid) {
    const { currentUser, status } = useCurrentUser();

    const viewerUid = currentUser?.uid || null;

    const canReadPresence = Boolean(
        uid &&
        viewerUid &&
        status === "ready"
    );

    const presenceKey = canReadPresence
        ? JSON.stringify([viewerUid, uid])
        : null;

    const [presence, setPresence] = useState({
        key: null,
        lastSeenAt: null,
        loading: false,
    });

    const [now, setNow] = useState(Date.now());

    // ==========================================
    // ОТРИМАННЯ НАЙНОВІШОЇ СЕСІЇ
    // ==========================================

    useEffect(() => {
        if (!canReadPresence) {
            setPresence({
                key: null,
                lastSeenAt: null,
                loading: false,
            });

            return;
        }

        let active = true;

        setPresence({
            key: presenceKey,
            lastSeenAt: null,
            loading: true,
        });

        const sessionsQuery = query(
            collection(
                db,
                "userPresence",
                uid,
                "sessions"
            ),
            orderBy("lastSeenAt", "desc"),
            limit(1)
        );

        const unsubscribe = onSnapshot(
            sessionsQuery,

            (snapshot) => {
                if (!active) return;

                const lastSeenAt = snapshot.docs[0]
                    ?.data({
                        serverTimestamps: "estimate",
                    })
                    ?.lastSeenAt
                    ?.toMillis?.();

                setPresence({
                    key: presenceKey,
                    lastSeenAt: Number.isFinite(lastSeenAt)
                        ? lastSeenAt
                        : null,
                    loading: false,
                });

                setNow(Date.now());
            },

            (error) => {
                if (!active) return;

                console.error(
                    "Помилка отримання онлайн-статусу:",
                    error
                );

                setPresence({
                    key: presenceKey,
                    lastSeenAt: null,
                    loading: false,
                });
            }
        );

        return () => {
            active = false;
            unsubscribe();
        };

    }, [uid, canReadPresence, presenceKey]);

    // ==========================================
    // АКТУАЛЬНІСТЬ ОНЛАЙН-СТАТУСУ
    // ==========================================

    const lastSeenAt =
        presence.key === presenceKey
            ? presence.lastSeenAt
            : null;

    useEffect(() => {
        if (!canReadPresence || lastSeenAt === null) {
            return;
        }

        const interval = setInterval(() => {
            setNow(Date.now());
        }, CHECK_INTERVAL);

        return () => clearInterval(interval);

    }, [canReadPresence, lastSeenAt]);

    // ==========================================
    // ФОРМУВАННЯ СТАТУСУ
    // ==========================================

    const loading = Boolean(
        uid &&
        (
            status === "loading" ||
            (
                canReadPresence &&
                (
                    presence.key !== presenceKey ||
                    presence.loading
                )
            )
        )
    );

    const online =
        canReadPresence &&
        !loading &&
        lastSeenAt !== null &&
        now - lastSeenAt >= 0 &&
        now - lastSeenAt < ONLINE_TIMEOUT;

    return {
        online,

        text: loading
            ? "Перевірка статусу..."
            : online
                ? "На платформі"
                : "Не в мережі",
    };
}