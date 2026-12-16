import {
    invalidateUserListingsCache,
} from "../../utils/cache/userListingsCache";
import { useEffect, useRef, useState } from "react";
import { CurrentUserContext } from "../../context/CurrentUserContext";
import { useNavigate } from "react-router-dom";

import {
    onAuthStateChanged,
    signOut,
} from "firebase/auth";

import {
    doc,
    onSnapshot,
} from "firebase/firestore";

import Swal from "sweetalert2";

import { auth, db } from "../../firebase";
import { stopAndRemoveUserPresence } from "../../utils/users/userPresence";

export default function UserAccessWatcher({ children }) {
    const navigate = useNavigate();
    const navigateRef = useRef(navigate);
    const processingRef = useRef(false);

    const [session, setSession] = useState({
        status: "loading",
        currentUser: null,
        profile: null,
    });

    useEffect(() => {
        navigateRef.current = navigate;
    }, [navigate]);

    useEffect(() => {
        let unsubscribeUser = null;
        let generation = 0;

        const unsubscribeAuth = onAuthStateChanged(
            auth,
            (user) => {
                const currentGeneration = ++generation;

                if (unsubscribeUser) {
                    unsubscribeUser();
                    unsubscribeUser = null;
                }

                processingRef.current = false;

                setSession({
                    status: user ? "loading" : "guest",
                    currentUser: null,
                    profile: null,
                });

                if (!user) return;

                const uid = user.uid;
                let previousPartnerState = null;
                const handleAccessLost = async (reason) => {

                    if (
                        sessionStorage.getItem("rboard_login_pending") === "true"
                    ) {
                        return;
                    }
                    if (
                        processingRef.current ||
                        currentGeneration !== generation ||
                        auth.currentUser?.uid !== uid
                    ) {
                        return;
                    }

                    processingRef.current = true;

                    // Зупиняємо нові оновлення онлайн-статусу
                    window.dispatchEvent(
                        new CustomEvent("rboard:presence-stop", {
                            detail: { uid },
                        })
                    );

                    stopAndRemoveUserPresence(uid).catch((error) => {
                        console.warn(
                            "Не вдалося очистити онлайн-статус:",
                            error
                        );
                    });

                    try {
                        if (auth.currentUser?.uid === uid) {
                            await signOut(auth);
                        }
                    } catch (error) {
                        console.error("Помилка виходу:", error);
                        processingRef.current = false;
                        return;
                    }

                    navigateRef.current("/", { replace: true });

                    await Swal.fire({
                        icon: reason === "deleted" ? "info" : "error",
                        title:
                            reason === "deleted"
                                ? "Ваш акаунт видалено"
                                : "Ваш акаунт заблоковано",
                        text:
                            reason === "deleted"
                                ? "Ваш обліковий запис було видалено адміністрацією RBoard."
                                : "Адміністрація RBoard обмежила доступ до вашого облікового запису. Для з'ясування причини зверніться до адміністрації.",
                        confirmButtonText: "Зрозуміло",
                        confirmButtonColor: "#2563eb",
                    });
                };

                unsubscribeUser = onSnapshot(
                    doc(db, "users", uid), { includeMetadataChanges: true },
                    (snapshot) => {
                        if (currentGeneration !== generation) return;
                        if (
                            snapshot.metadata.fromCache ||
                            snapshot.metadata.hasPendingWrites
                        ) {
                            return;
                        }
                        if (!snapshot.exists()) {
                            setSession({
                                status: "deleted",
                                currentUser: null,
                                profile: null,
                            });

                            void handleAccessLost("deleted");
                            return;
                        }

                        const userData = snapshot.data();

                        if (userData.blocked === true) {
                            setSession({
                                status: "blocked",
                                currentUser: null,
                                profile: null,
                            });

                            void handleAccessLost("blocked");
                            return;
                        }
                        const currentPartnerState = JSON.stringify([
                            userData.partner === true,
                            userData.partner === true
                                ? userData.partnerType || ""
                                : "",
                        ]);

                        if (
                            previousPartnerState !== null &&
                            previousPartnerState !== currentPartnerState
                        ) {
                            invalidateUserListingsCache(uid);

                            window.location.reload();

                            return;
                        }

                        previousPartnerState = currentPartnerState;
                        setSession({
                            status: "ready",
                            currentUser: user,
                            profile: userData,
                        });
                    },
                    (error) => {
                        if (currentGeneration !== generation) return;

                        setSession({
                            status: "error",
                            currentUser: null,
                            profile: null,
                        });

                        console.error(
                            "Помилка перевірки доступу:",
                            error
                        );
                    }
                );
            }
        );

        return () => {
            generation++;
            unsubscribeAuth();

            if (unsubscribeUser) {
                unsubscribeUser();
            }
        };
    }, []);

    return (
        <CurrentUserContext.Provider value={session}>
            {children}
        </CurrentUserContext.Provider>
    );
}
