import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

const HEARTBEAT_INTERVAL = 3 * 60 * 1000;
const MIN_UPDATE_INTERVAL = 60 * 1000;
export const startUserPresence = (uid) => {
  if (!uid) return async () => { };

  const sessionsRef = collection(
    db,
    "userPresence",
    uid,
    "sessions"
  );

  const presenceRef = doc(sessionsRef);

  let stopped = false;
  let created = false;
  let writing = null;
  let stopping = null;
  let lastUpdateAt = null;
  const isCurrentUser = () =>
    !stopped && auth.currentUser?.uid === uid;



  const updatePresence = async () => {
    if (
      !isCurrentUser() ||
      writing ||
      !navigator.onLine ||
      document.visibilityState !== "visible"
    ) {
      return;
    }

    const now = performance.now();

    // Не допускаємо надто частих записів.
    if (
      lastUpdateAt !== null &&
      now - lastUpdateAt < MIN_UPDATE_INTERVAL
    ) {
      return;
    }

    lastUpdateAt = now;

    const task = (async () => {
      try {
        await setDoc(presenceRef, {
          lastSeenAt: serverTimestamp(),
        });

        created = true;
        lastUpdateAt = performance.now();

      } catch (error) {
        if (!stopped) {
          console.error(
            "Помилка оновлення онлайн-статусу:",
            error
          );
        }
      }
    })();

    writing = task;

    try {
      await task;
    } finally {
      if (writing === task) {
        writing = null;
      }
    }
  };
  updatePresence();

  const interval = setInterval(() => {
    void updatePresence();
  }, HEARTBEAT_INTERVAL);

  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      updatePresence();
    }
  };

  const handleOnline = () => {
    updatePresence();
  };

  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  window.addEventListener("online", handleOnline);

  const stopTracking = () => {
    if (stopping) return stopping;

    stopped = true;

    clearInterval(interval);

    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.removeEventListener(
      "online",
      handleOnline
    );

    stopping = (async () => {
      if (writing) {
        await writing;
      }

      if (!created || auth.currentUser?.uid !== uid) {
        return;
      }

      try {
        await deleteDoc(presenceRef);
      } catch (error) {
        if (
          error.code === "permission-denied" &&
          auth.currentUser?.uid !== uid
        ) {
          return;
        }

        console.error(
          "Помилка видалення сесії:",
          error
        );
      }
    })();

    return stopping;
  };

  return stopTracking;
};

export const stopAndRemoveUserPresence = async (uid) => {
  if (!uid) return;

  const pending = [];

  window.dispatchEvent(
    new CustomEvent("rboard:presence-stop", {
      detail: {
        uid,
        pending,
      },
    })
  );

  let timeoutId;

  try {
    await Promise.race([
      Promise.allSettled(pending),

      new Promise((resolve) => {
        timeoutId = setTimeout(resolve, 1500);
      }),
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
};
