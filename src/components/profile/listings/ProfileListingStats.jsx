
import { useEffect, useState } from "react";
import {
    collection,
    getDocs,
    query,
    where,
} from "firebase/firestore";

import {
    Eye,
    AlertCircle,
    MessageCircle,
} from "lucide-react";
import SelectListingModal from "../reviews/SelectListingModal";
import { auth, db } from "../../../firebase";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import Skeleton from "../../ui/Skeleton";
const isActiveListing = (listing) => {
    if (listing.status !== "approved") {
        return false;
    }

    const expiresAt =
        listing.expiresAt?.toDate?.() ||
        (listing.expiresAt instanceof Date
            ? listing.expiresAt
            : listing.expiresAt
                ? new Date(listing.expiresAt)
                : null);

    return (
        expiresAt instanceof Date &&
        !Number.isNaN(expiresAt.getTime()) &&
        expiresAt.getTime() > Date.now()
    );
};

export default function ProfileListingStats({
    profileUid,
    isOwner = false,
    showMessageButton = false,
    adminChat = false,
    recipientProfile = null,
    onOpenPartnerInquiry,
}) {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [chatSelection, setChatSelection] = useState(null);

    const isWebDeveloper =
        recipientProfile?.partner === true &&
        recipientProfile?.partnerType === "web_development";
    useEffect(() => {
        if (!profileUid) {
            setStats(null);
            setLoading(false);
            return;
        }

        let active = true;

        const loadStats = async () => {
            setLoading(true);
            setError(false);
            setStats(null);

            try {
                const constraints = [
                    where("author.uid", "==", profileUid),
                ];

                // Відвідувачі читають тільки схвалені.
                if (!isOwner) {
                    constraints.push(
                        where("status", "==", "approved")
                    );
                }

                const snapshot = await getDocs(
                    query(
                        collection(db, "listings"),
                        ...constraints
                    )
                );

                if (!active) return;

                const listings = snapshot.docs.map((item) => ({
                    ...item.data(),
                    id: item.id,
                }));

                const activeListings = listings
                    .filter(isActiveListing)
                    .map((item) => ({
                        id: item.id,
                        title: item.title || "Оголошення без назви",
                        status: item.status,
                        expiresAt: item.expiresAt,
                    }));

                const activeCount = activeListings.length;

                const rejectedCount = isOwner
                    ? listings.filter(
                        (item) => item.status === "rejected"
                    ).length
                    : null;

                const totalViews = listings.reduce(
                    (sum, item) => {
                        const views = Number(item.views);

                        return (
                            sum +
                            (Number.isFinite(views)
                                ? Math.max(0, views)
                                : 0)
                        );
                    },
                    0
                );

                setStats({
                    total: listings.length,
                    active: activeCount,
                    rejected: rejectedCount,
                    views: totalViews,
                    activeListings,
                });
            } catch (err) {
                if (!active) return;

                console.error(
                    "Помилка завантаження статистики:",
                    err
                );

                setError(true);
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadStats();

        return () => {
            active = false;
        };
    }, [profileUid, isOwner]);

    const handleOpenChat = async () => {
        const currentUser = auth.currentUser;

        if (!currentUser) {
            await Swal.fire({
                icon: "info",
                title: "Потрібна авторизація",
                text: "Щоб написати автору, увійдіть у свій обліковий запис RBoard.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        if (
            !profileUid ||
            isOwner ||
            currentUser.uid === profileUid
        ) {
            return;
        }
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

        if (isWebDeveloper) {
            onOpenPartnerInquiry?.();
            return;
        }
        setChatSelection({
            profileUid,
            viewerUid: currentUser.uid,
        });
    };
 
    const handleConfirmChat = (listingId) => {
        const currentUser = auth.currentUser;

        if (
            !currentUser ||
            !chatSelection ||
            currentUser.uid !== chatSelection.viewerUid ||
            chatSelection.profileUid !== profileUid ||
            currentUser.uid === profileUid ||
            isOwner
        ) {
            return "Не вдалося відкрити чат. Спробуйте ще раз.";
        }

        const listing = stats?.activeListings?.find(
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


    if (loading) {
        return (
            <div
                role="status"
                className="mt-4 border-t border-border pt-4"
            >
                <span className="sr-only">
                    Завантаження статистики...
                </span>

                <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                    <Skeleton className="h-5 w-20 rounded-lg" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />

                    {isOwner && (
                        <Skeleton className="h-6 w-24 rounded-full" />
                    )}

                    <Skeleton className="h-5 w-36 rounded-lg" />

                    {showMessageButton && !isOwner && (
                        <Skeleton className="h-11 w-full rounded-xl sm:ml-auto sm:w-40" />
                    )}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mt-4 flex items-center gap-2 text-xs text-tertiary">
                <AlertCircle size={15} />
                Статистика тимчасово недоступна
            </div>
        );
    }

    if (!stats) return null;

    return (
        <div className="mt-4 border-t border-border pt-4">



            {/* Статистика оголошень і переглядів */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 sm:justify-start">

                {/* Кількість оголошень */}

                <div className="flex flex-col items-center gap-2 sm:flex-row sm:flex-wrap sm:justify-start">
                    <span className="text-xs font-semibold text-secondary sm:text-sm">
                        Оголошення:
                    </span>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent dark:bg-accent/10 dark:ring-1 dark:ring-inset dark:ring-accent/30">
                            Всього: {stats.total}
                        </span>

                        <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-600 dark:bg-success/10 dark:text-success dark:ring-1 dark:ring-inset dark:ring-success/30">
                            Активні: {stats.active}
                        </span>

                        {isOwner && (
                            <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600 dark:bg-danger/10 dark:text-danger dark:ring-1 dark:ring-inset dark:ring-danger/30">
                                Неактивні: {stats.rejected}
                            </span>
                        )}
                    </div>
                </div>
                {/* Перегляди */}
                <div className="flex shrink-0 items-center gap-2">
                    <Eye size={17} className="text-accent" />

                    <span className="text-xs font-medium text-secondary sm:text-sm">
                        Всього переглядів:
                    </span>

                    <span className="text-sm font-medium text-accent">
                        {stats.views.toLocaleString("uk-UA")}
                    </span>
                </div>
                {showMessageButton && !isOwner && (
                    <button
                        type="button"
                        onClick={handleOpenChat}
                        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 sm:ml-auto sm:w-auto"
                    >
                        <MessageCircle size={18} />
                        {adminChat
                            ? "Написати користувачу"
                            : isWebDeveloper
                                ? "Обговорити проєкт"
                                : "Написати автору"}
                    </button>
                )}
            </div>

            {showMessageButton &&
                !isOwner &&
                chatSelection?.profileUid === profileUid && (
                    <SelectListingModal
                        listings={
                            (stats.activeListings || [])
                                .filter(isActiveListing)
                        }
                        onClose={() => setChatSelection(null)}
                        onConfirm={handleConfirmChat}
                    />

                )}
        </div>
    );
}
