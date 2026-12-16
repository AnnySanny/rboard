import { useEffect } from "react";

import { useCurrentUser } from "../../context/CurrentUserContext";
import { startUserPresence } from "../../utils/users/userPresence";

export default function UserPresenceTracker() {
    const { currentUser, status } = useCurrentUser();

    const uid =
        status === "ready"
            ? currentUser?.uid
            : null;

    useEffect(() => {
        if (!uid) return;

        const stopTracking = startUserPresence(uid);

        const handlePresenceStop = (event) => {
            if (event.detail?.uid !== uid) {
                return;
            }

            const task = stopTracking();

            event.detail?.pending?.push(task);
        };

        window.addEventListener(
            "rboard:presence-stop",
            handlePresenceStop
        );

        return () => {
            window.removeEventListener(
                "rboard:presence-stop",
                handlePresenceStop
            );

            void stopTracking();
        };
    }, [uid]);

    return null;
}