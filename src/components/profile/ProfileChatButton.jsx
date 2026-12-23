import { useState } from "react";
import {
    collection,
    getDocs,
    query,
    where,
} from "firebase/firestore";

import { MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

import { auth, db } from "../../firebase";
import SelectListingModal from "./reviews/SelectListingModal";

const isActiveListing = (listing) => {
    if (listing.status !== "approved") return false;

    const expiresAt =
        listing.expiresAt?.toDate?.() ||
        new Date(listing.expiresAt);

    return expiresAt.getTime() > Date.now();
};

export default function ProfileChatButton({
    profileUid,
    adminChat,
    recipientProfile,
    onOpenPartnerInquiry,
}) {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [chatSelection, setChatSelection] = useState(null);

    const isWebDeveloper =
        recipientProfile?.partner === true &&
        recipientProfile?.partnerType === "web_development";

    const handleOpenChat = async () => {
        if (loading) return;

        const viewer = auth.currentUser;

        if (!viewer) {
            await Swal.fire({
                icon: "info",
                title: "Потрібна авторизація",
                text: "Увійдіть у свій обліковий запис RBoard.",
                confirmButtonText: "Зрозуміло",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        if (!profileUid || viewer.uid === profileUid) {
            return;
        }

        // Чат адміністрації
        if (adminChat) {
            const params = new URLSearchParams({
                mode: "support",
                to: profileUid,
            });

            navigate(`/dashboard/chats?${params.toString()}`, {
                state: {
                    supportRecipient: {
                        uid: profileUid,
                        name:
                            recipientProfile?.login ||
                            "Користувач RBoard",
                        avatarUrl:
                            recipientProfile?.avatarUrl || null,
                    },
                },
            });

            return;
        }

        // Обговорення проєкту з партнером
        if (isWebDeveloper) {
            onOpenPartnerInquiry?.();
            return;
        }

        // Завантажуємо оголошення лише при відкритті чату
        setLoading(true);

        try {
            const snapshot = await getDocs(
                query(
                    collection(db, "listings"),
                    where("author.uid", "==", profileUid),
                    where("status", "==", "approved")
                )
            );

            const listings = snapshot.docs
                .map((item) => ({
                    ...item.data(),
                    id: item.id,
                }))
                .filter(isActiveListing)
                .map((item) => ({
                    id: item.id,
                    title: item.title || "Оголошення без назви",
                    status: item.status,
                    expiresAt: item.expiresAt,
                }));

            if (auth.currentUser?.uid !== viewer.uid) return;

            setChatSelection({
                viewerUid: viewer.uid,
                profileUid,
                listings,
            });

        } catch (error) {
            console.error(
                "Помилка завантаження оголошень:",
                error
            );

            Swal.fire({
                icon: "error",
                title: "Не вдалося відкрити чат",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

        } finally {
            setLoading(false);
        }
    };

    const handleConfirmChat = (listingId) => {
        const viewer = auth.currentUser;

        if (
            !viewer ||
            !chatSelection ||
            viewer.uid !== chatSelection.viewerUid ||
            profileUid !== chatSelection.profileUid ||
            viewer.uid === profileUid
        ) {
            return "Не вдалося відкрити чат.";
        }

        const listing = chatSelection.listings.find(
            (item) => item.id === listingId
        );

        if (!listing || !isActiveListing(listing)) {
            return "Це оголошення вже неактивне.";
        }

        const params = new URLSearchParams({
            to: profileUid,
            listing: listing.id,
        });

        setChatSelection(null);

        navigate(`/user/chats?${params.toString()}`);
    };

    return (
        <>
            <button
                type="button"
                onClick={handleOpenChat}
                disabled={loading}
                className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition hover:bg-brand-hover disabled:opacity-60 sm:w-auto"
            >
                <MessageCircle size={18} />

                {loading
                    ? "Завантаження..."
                    : adminChat
                        ? "Написати користувачу"
                        : isWebDeveloper
                            ? "Обговорити проєкт"
                            : "Написати автору"}
            </button>

            {chatSelection?.profileUid === profileUid && (
                <SelectListingModal
                    listings={chatSelection.listings.filter(
                        isActiveListing
                    )}
                    onClose={() => setChatSelection(null)}
                    onConfirm={handleConfirmChat}
                />
            )}
        </>
    );
}