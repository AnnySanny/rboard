import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";

import {
    collection,
    count,
    doc,
    getAggregateFromServer,
    getDoc,
    sum,
} from "firebase/firestore";

import PortfolioServices from "../../components/profile/portfolio/PortfolioServices";
import MobileProfileHeader from "../../components/profile/MobileProfileHeader";
import PortfolioProjects from "../../components/profile/portfolio/PortfolioProjects";
import ProfileHeaderMetrics from "../../components/profile/ProfileHeaderMetrics";
import PortfolioTestimonials from "../../components/profile/portfolio/PortfolioTestimonials";
import ProfileSkeleton from "../../components/profile/ProfileSkeleton";
import {
    UserRound,
    Pencil,
    ArrowLeft,
} from "lucide-react";
import ProfileBio from "../../components/profile/ProfileBio";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import ProfileEditor from "../../components/profile/editor/ProfileEditor";
import ProfileContacts from "../../components/profile/editor/ProfileContacts";
import ProfileListingsRouter from "../../components/profile/listings/ProfileListingsRouter";
import ProfileChatButton from "../../components/profile/ProfileChatButton";
import ProfileReviews from "../../components/profile/reviews/ProfileReviews";
import { auth, db } from "../../firebase";
import Swal from "sweetalert2";

import WebDevelopmentInquiryModal from "../../components/partners/WebDevelopmentInquiryModal";

import {
    sendChatMessage,
} from "../../utils/chats/chatService";

import {
    notifyChatMessage,
} from "../../utils/chats/chatInteraction";
import { useCurrentUser } from "../../context/CurrentUserContext";
import useUserPresence from "../../hooks/useUserPresence";

export default function UserProfile({
    adminView = false,
}) {

    const navigate = useNavigate();

    const [partnerInquiry, setPartnerInquiry] = useState(null);
    const { uid } = useParams();
    const location = useLocation();

    const trackedProfileVisitRef = useRef(null);



    const {
        currentUser,
        profile: currentProfile,
        status,
    } = useCurrentUser();

    const authLoading = status === "loading";

    const [publicProfileState, setPublicProfileState] = useState({
        uid: null,
        status: "idle",
        profile: null,
        error: "",
    });

    const [reviewsVersion, setReviewsVersion] = useState(0);
    const [isEditing, setIsEditing] = useState(false);



    const [reviewStats, setReviewStats] = useState({
        count: 0,
        average: 0,
        loading: true,
    });
    const profileUid = uid || currentUser?.uid || null;
    const presence = useUserPresence(profileUid);
    const isOwner = Boolean(
        currentUser &&
        profileUid === currentUser.uid
    );
    const profile = useMemo(() => {
        if (isOwner) {
            return currentProfile
                ? {
                    ...currentProfile,
                    uid: profileUid,
                }
                : null;
        }

        return publicProfileState.uid === profileUid
            ? publicProfileState.profile
            : null;

    }, [
        isOwner,
        currentProfile,
        profileUid,
        publicProfileState,
    ]);
    useEffect(() => {
        if (!profileUid) return;

        let active = true;

        const loadReviewStats = async () => {
            setReviewStats({
                count: 0,
                average: 0,
                loading: true,
            });

            try {
                const reviewsCollection = collection(
                    db,
                    "publicProfiles",
                    profileUid,
                    "reviews"
                );

                const snapshot = await getAggregateFromServer(
                    reviewsCollection,
                    {
                        reviewCount: count(),
                        ratingSum: sum("rating"),
                    }
                );

                if (!active) return;

                const data = snapshot.data();

                const reviewCount = data.reviewCount || 0;
                const ratingSum = data.ratingSum || 0;

                const average =
                    reviewCount > 0
                        ? ratingSum / reviewCount
                        : 0;

                setReviewStats({
                    count: reviewCount,
                    average,
                    loading: false,
                });
            } catch (error) {
                console.error(
                    "Помилка завантаження рейтингу:",
                    error
                );

                if (active) {
                    setReviewStats({
                        count: 0,
                        average: 0,
                        loading: false,
                    });
                }
            }
        };

        loadReviewStats();

        return () => {
            active = false;
        };
    }, [profileUid, reviewsVersion]);



    useEffect(() => {
        if (
            authLoading ||
            !profileUid ||
            isOwner
        ) {
            return;
        }

        let active = true;

        const loadProfile = async () => {
            setPublicProfileState({
                uid: profileUid,
                status: "loading",
                profile: null,
                error: "",
            });

            try {
                const snapshot = await getDoc(
                    doc(db, "publicProfiles", profileUid)
                );

                if (!active) return;

                if (!snapshot.exists()) {
                    setPublicProfileState({
                        uid: profileUid,
                        status: "error",
                        profile: null,
                        error: "Профіль користувача не знайдено.",
                    });

                    return;
                }

                setPublicProfileState({
                    uid: profileUid,
                    status: "ready",
                    profile: {
                        ...snapshot.data(),
                        uid: profileUid,
                    },
                    error: "",
                });

            } catch (error) {
                console.error("Помилка профілю:", error);

                if (!active) return;

                setPublicProfileState({
                    uid: profileUid,
                    status: "error",
                    profile: null,
                    error: "Не вдалося завантажити профіль.",
                });
            }
        };

        void loadProfile();

        return () => {
            active = false;
        };

    }, [profileUid, authLoading, isOwner]);

    const loading =
        authLoading ||
        (
            Boolean(profileUid) &&
            !isOwner &&
            (
                publicProfileState.uid !== profileUid ||
                publicProfileState.status === "loading"
            )
        );

    const error = !profileUid
        ? status === "guest"
            ? "Увійдіть, щоб переглянути свій профіль."
            : "Не вдалося перевірити ваш профіль."
        : isOwner
            ? !currentProfile
                ? "Не вдалося завантажити профіль."
                : ""
            : publicProfileState.uid === profileUid
                ? publicProfileState.error
                : "";



    useEffect(() => {
        if (
            loading ||
            error ||
            !profile ||
            !profileUid ||
            profile.uid !== profileUid ||
            isOwner ||
            adminView
        ) {
            return;
        }

        const visitKey = `${profileUid}:${location.key}`;

        // Захист від повторної реєстрації
        if (trackedProfileVisitRef.current === visitKey) {
            return;
        }

        trackedProfileVisitRef.current = visitKey;



    }, [
        loading,
        error,
        profile,
        profileUid,
        isOwner,
        adminView,
        location.key,
    ]);

    const getDaysOnRBoard = (value) => {
        if (!value) return null;

        const date =
            value?.toDate?.() ||
            (value instanceof Date
                ? value
                : new Date(value));

        if (Number.isNaN(date.getTime())) {
            return null;
        }

        const now = new Date();

        const startDay = Date.UTC(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
        );

        const today = Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        return Math.max(
            0,
            Math.floor(
                (today - startDay) / 86400000
            )
        );
    };

    const cityName =
        typeof profile?.city === "string"
            ? profile.city
            : profile?.city?.name || "";

    const showCity = !profile?.privacy?.hideCity;

    const handleProfileSaved = () => {
        setIsEditing(false);
    };
    const isWebDeveloper =
        profile?.partner === true &&
        profile?.partnerType === "web_development";
    const adminChat =
        status === "ready" &&
        currentProfile?.role === "admin" &&
        currentProfile?.blocked !== true;

    const handleOpenPartnerInquiry = async (
        referenceProject = null
    ) => {

        const viewer = auth.currentUser;

        if (!isWebDeveloper || isOwner || adminChat || adminView) {
            return;
        }

        if (!viewer) {

            await Swal.fire({
                icon: "info",
                title: "Потрібна авторизація",
                text: "Увійдіть у свій обліковий запис, щоб обговорити проєкт.",
                confirmButtonText: "Зрозуміло",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;

        }

        setPartnerInquiry({
            profileUid,
            viewerUid: viewer.uid,
            referenceProject,
        });

    };
    const handleConfirmPartnerChat = async (message) => {

        const currentUser = auth.currentUser;

        if (
            !currentUser ||
            !partnerInquiry ||
            partnerInquiry.viewerUid !== currentUser.uid ||
            partnerInquiry.profileUid !== profileUid ||
            currentUser.uid === profileUid ||
            isOwner ||
            adminChat ||
            !isWebDeveloper
        ) {
            return "Не вдалося відкрити чат.";
        }

        try {

            if (auth.currentUser?.uid !== currentUser.uid) {
                return "Сесія змінилася. Спробуйте ще раз.";
            }

            const sentMessage = await sendChatMessage({
                chatType: "partner",
                partnerUid: profileUid,
                recipientUid: profileUid,
                senderUid: currentUser.uid,
                text: message,
            });


            void notifyChatMessage(
                sentMessage,
                currentUser
            );

            const params = new URLSearchParams({
                chat: sentMessage.chatId,
            });

            navigate(`/user/chats?${params.toString()}`);

            return true;

        } catch (error) {

            console.error(
                "Помилка надсилання запиту партнеру:",
                error
            );

            return error.code === "permission-denied"
                ? "Партнерський діалог недоступний."
                : "Не вдалося надіслати запит. Спробуйте ще раз.";

        }
    };

    return (
        <div
            className={
                adminView
                    ? "w-full"
                    : "flex min-h-screen flex-col bg-page"
            }
        >
            {!adminView && <Navbar />}

            <main className="flex-1">
                <div
                    className={
                        adminView
                            ? "mx-auto max-w-6xl py-2"
                            : "mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
                    }
                >

                    {loading ? (
                        <ProfileSkeleton />
                    ) : error ? (
                        <div className="flex min-h-[65vh] items-center justify-center">
                            <div className="w-full max-w-lg rounded-3xl border border-border bg-surface px-6 py-12 text-center shadow-card sm:px-10 sm:py-14">

                                {/* Іконка */}
                                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-accent-soft ring-1 ring-accent-border">
                                    <UserRound
                                        size={38}
                                        strokeWidth={1.8}
                                        className="text-accent"
                                    />
                                </div>

                                {/* Заголовок */}
                                <h1 className="mt-6 text-xl font-black tracking-tight text-primary sm:text-2xl">
                                    {error === "Увійдіть, щоб переглянути свій профіль."
                                        ? "Потрібна авторизація"
                                        : "Не вдалося відкрити профіль"}
                                </h1>

                                {/* Опис */}
                                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-tertiary">
                                    {error === "Увійдіть, щоб переглянути свій профіль."
                                        ? "Увійдіть у свій акаунт RBoard, щоб переглядати та редагувати особистий профіль."
                                        : error}
                                </p>

                                {/* Кнопка */}
                                <Link
                                    to="/"
                                    className="mx-auto mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-7 py-3.5 text-sm font-bold text-on-brand shadow-card transition duration-200 hover:bg-brand-hover hover:shadow-elevated active:scale-[0.98] sm:w-auto"
                                >
                                    <ArrowLeft size={18} />
                                    На головну
                                </Link>

                            </div>
                        </div>
                    ) : (

                        <div className="space-y-6">
                            {!isEditing && (
                                <>
                                    {/* Основна інформація */}
                                    <section className="relative rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">
                                        {isOwner && (
                                            <button
                                                type="button"
                                                onClick={() => setIsEditing(true)}
                                                className="absolute right-4 top-4 z-10 hidden sm:flex h-11 w-11 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition duration-200 hover:border-accent hover:bg-accent/20 hover:text-accent active:scale-95 sm:right-6 sm:top-6"
                                                aria-label="Редагувати профіль"
                                                title="Редагувати профіль"
                                            >
                                                <Pencil size={21} strokeWidth={2} />
                                            </button>
                                        )}
                                        <div className="relative isolate flex flex-col gap-0 sm:flex-row sm:items-start sm:gap-6">

                                            {/* Декоративний фон ПК */}
                                            <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-24 overflow-hidden rounded-2xl bg-gradient-to-br from-accent-soft via-muted to-accent-soft sm:block">

                                                <div className="absolute -left-8 -bottom-20 h-40 w-40 rounded-full bg-accent/10" />

                                                <div className="absolute left-[8%] -top-16 h-40 w-40 rounded-full bg-accent/10" />

                                                <div className="absolute left-[38%] -bottom-24 h-48 w-48 rounded-full bg-accent/5" />

                                                <div className="absolute right-[18%] -top-28 h-56 w-56 rounded-full bg-accent/10" />

                                                <div className="absolute -right-12 -bottom-20 h-44 w-44 rounded-full bg-accent/10" />

                                            </div>

                                            <MobileProfileHeader
                                                profile={profile}
                                                isOwner={isOwner}
                                                onEdit={() => setIsEditing(true)}
                                                showPresence={Boolean(currentUser)}
                                                presence={presence}
                                                reviewStats={reviewStats}
                                                daysOnRBoard={getDaysOnRBoard(profile.createdAt)}
                                                cityName={cityName}
                                                showCity={showCity}
                                            />

                                            <div className="hidden w-40 shrink-0 flex-col items-center sm:flex lg:w-44">

                                                <div className="h-24 w-full" />

                                                {/* Аватарка */}
                                                <div
                                                    className={`relative z-10 -mt-12 flex h-28 w-28 items-center justify-center rounded-full border-[3px] bg-surface p-1 lg:h-32 lg:w-32 ${!currentUser ||
                                                        presence.text === "Перевірка статусу..."
                                                        ? "border-accent-soft"
                                                        : presence.online
                                                            ? "border-emerald-500 dark:border-success"
                                                            : "border-red-400 dark:border-danger"
                                                        }`}
                                                >

                                                    <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-muted">

                                                        {profile.avatarUrl ? (
                                                            <img
                                                                src={profile.avatarUrl}
                                                                alt="Фото профілю"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <UserRound
                                                                size={52}
                                                                className="text-tertiary"
                                                            />
                                                        )}

                                                    </div>
                                                </div>

                                                {/* Статус під аватаркою */}
                                                {currentUser && (
                                                    <span
                                                        className={`mt-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold ${presence.text === "Перевірка статусу..."
                                                            ? "text-tertiary"
                                                            : presence.online
                                                                ? "text-success"
                                                                : "text-danger"
                                                            }`}
                                                    >

                                                        <span
                                                            className={`h-2 w-2 shrink-0 rounded-full ${presence.text === "Перевірка статусу..."
                                                                ? "bg-slate-400"
                                                                : presence.online
                                                                    ? "bg-emerald-500"
                                                                    : "bg-red-400"
                                                                }`}
                                                        />

                                                        {presence.text}

                                                    </span>
                                                )}

                                            </div>

                                            <div className="min-w-0 flex-1 text-center sm:text-left">
                                                <div className="hidden sm:block">
                                                    {/* Ім'я та опис */}
                                                    <div className="flex min-h-24 flex-col items-start justify-center py-3 pr-14">
                                                        <h1 className="min-w-0 break-words text-3xl font-black text-primary">
                                                            {profile.login || "Користувач RBoard"}
                                                        </h1>

                                                        <ProfileBio
                                                            key={profile.bio}
                                                            bio={profile.bio}
                                                            limit={220}
                                                            className="mt-1"
                                                        />
                                                    </div>



                                                    {/* Основні показники */}
                                                    <ProfileHeaderMetrics
                                                        reviewStats={reviewStats}
                                                        daysOnRBoard={getDaysOnRBoard(profile.createdAt)}
                                                        cityName={cityName}
                                                        showCity={showCity}
                                                    />

                                                </div>
                                                <ProfileContacts
                                                    embedded
                                                    profile={
                                                        isOwner
                                                            ? {
                                                                ...profile,
                                                                city: profile.privacy?.hideCity
                                                                    ? ""
                                                                    : profile.city,

                                                                phone: profile.privacy?.hidePhone
                                                                    ? ""
                                                                    : profile.phone,

                                                                additionalContacts:
                                                                    profile.privacy?.hideContacts
                                                                        ? {}
                                                                        : Object.fromEntries(
                                                                            Object.entries(
                                                                                profile.additionalContacts || {}
                                                                            ).map(([key, value]) => [
                                                                                key,
                                                                                typeof value === "string"
                                                                                    ? value
                                                                                    : value?.enabled
                                                                                        ? value.value || ""
                                                                                        : "",
                                                                            ])
                                                                        ),
                                                            }
                                                            : profile
                                                    }
                                                >
                                                    {!isOwner && (
                                                        <ProfileChatButton
                                                            key={profileUid}
                                                            profileUid={profileUid}
                                                            adminChat={adminChat}
                                                            recipientProfile={profile}
                                                            onOpenPartnerInquiry={handleOpenPartnerInquiry}
                                                        />
                                                    )}
                                                </ProfileContacts>
                                            </div>
                                        </div>
                                    </section>
                                    {/* Портфоліо веброзробника */}

                                    {isWebDeveloper && (
                                        <>
                                            <PortfolioServices
                                                key={`services-${profileUid}`}
                                                profileUid={profileUid}
                                                isOwner={isOwner}
                                            />

                                            <PortfolioProjects
                                                key={`projects-${profileUid}`}
                                                profileUid={profileUid}
                                                isOwner={isOwner}
                                                onDiscussProject={
                                                    !isOwner && !adminChat && !adminView
                                                        ? handleOpenPartnerInquiry
                                                        : undefined
                                                }
                                            />

                                            <PortfolioTestimonials
                                                key={`testimonials-${profileUid}`}
                                                profileUid={profileUid}
                                                isOwner={isOwner}
                                            />
                                        </>
                                    )}
                                    {/* Оголошення користувача або партнера */}
                                    <ProfileListingsRouter
                                        profileUid={profileUid}
                                        isPartner={profile?.partner === true}
                                        partnerType={profile?.partnerType}
                                    />
                                    <ProfileReviews
                                        profileUid={profileUid}
                                        currentUser={currentUser}
                                        isOwner={isOwner}
                                        profile={profile}
                                        onReviewsChanged={() =>
                                            setReviewsVersion((previous) => previous + 1)
                                        }
                                    />

                                </>
                            )}

                            {isOwner && isEditing && (
                                <section className="rounded-3xl border border-accent-border bg-surface p-5 shadow-card sm:p-8 dark:border-accent/30">
                                    <ProfileEditor
                                        profile={profile}
                                        onSaved={handleProfileSaved}
                                        onCancel={() => setIsEditing(false)}
                                    />
                                </section>
                            )}

                        </div>
                    )}

                </div>
            </main>
            {isWebDeveloper &&
                !isOwner &&
                !adminChat &&
                !adminView &&
                partnerInquiry?.profileUid === profileUid &&
                partnerInquiry?.viewerUid === currentUser?.uid && (

                    <WebDevelopmentInquiryModal
                        referenceProject={partnerInquiry.referenceProject}
                        onClose={() => setPartnerInquiry(null)}
                        onConfirm={handleConfirmPartnerChat}
                    />

                )}
            {!adminView && <Footer />}
        </div>
    );
}
