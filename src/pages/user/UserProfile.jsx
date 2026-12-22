import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";

import {
    collection,
    count,
    doc,
    getAggregateFromServer,
    getDoc,
    getDocFromServer,
    sum,
} from "firebase/firestore";

import PortfolioServices from "../../components/profile/portfolio/PortfolioServices";

import PortfolioProjects from "../../components/profile/portfolio/PortfolioProjects";

import PortfolioTestimonials from "../../components/profile/portfolio/PortfolioTestimonials";
import ProfileSkeleton from "../../components/profile/ProfileSkeleton";
import Skeleton from "../../components/ui/Skeleton";
import {
    UserRound,
    MapPin,
    CalendarDays,
    Pencil,
    ArrowLeft,
    Star,
    MessageSquareText,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import ProfileEditor from "../../components/profile/editor/ProfileEditor";
import ProfileContacts from "../../components/profile/editor/ProfileContacts";
import ProfileListingsRouter from "../../components/profile/listings/ProfileListingsRouter";
import ProfileListingStats from "../../components/profile/listings/ProfileListingStats";
import ProfileReviews from "../../components/profile/reviews/ProfileReviews";
import { auth, db } from "../../firebase";
import Swal from "sweetalert2";

import WebDevelopmentInquiryModal from "../../components/partners/WebDevelopmentInquiryModal";

import {
    getPartnerChatId,
    sendChatMessage,
} from "../../utils/chats/chatService";

import {
    showChatSafetyWarning,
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
    const getJoinedDate = (value) => {
        const date = value?.toDate?.();

        if (!date) return null;

        return date.toLocaleDateString("uk-UA", {
            month: "long",
            year: "numeric",
        });
    };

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

            const chatId = getPartnerChatId(
                profileUid,
                currentUser.uid
            );

            const safetyKey =
                `rboard_chat_safety_v1_${currentUser.uid}`;

            let warningDisabled = false;
            let rememberChoice = false;

            try {
                warningDisabled =
                    localStorage.getItem(safetyKey) === "true";
            } catch {
                // Сховище браузера недоступне.
            }

            if (!warningDisabled) {

                const existingChat = await getDocFromServer(
                    doc(db, "chats", chatId)
                );

                if (!existingChat.exists()) {

                    const confirmation =
                        await showChatSafetyWarning();

                    if (!confirmation) {
                        return false;
                    }

                    rememberChoice = confirmation.remember;

                }
            }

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

            if (rememberChoice) {
                try {
                    localStorage.setItem(safetyKey, "true");
                } catch {
                    // Повідомлення вже надіслано.
                }
            }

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
                                                className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent transition duration-200 hover:border-accent hover:bg-accent/20 hover:text-accent active:scale-95 sm:right-6 sm:top-6"
                                                aria-label="Редагувати профіль"
                                                title="Редагувати профіль"
                                            >
                                                <Pencil size={21} strokeWidth={2} />
                                            </button>
                                        )}
                                        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">

                                            <div className="mx-auto flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-accent-soft bg-muted dark:border-accent/25 sm:mx-0 sm:h-32 sm:w-32">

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

                                            <div className="min-w-0 flex-1 text-center sm:text-left">
                                                <div className="flex items-center justify-center gap-2 sm:justify-start">

                                                    <h1 className="min-w-0 break-words text-2xl font-black text-primary sm:text-3xl">
                                                        {profile.login || "Користувач RBoard"}
                                                    </h1>

                                                </div>


                                                {/* Онлайн-статус бачать лише авторизовані */}
                                                {currentUser && (
                                                    <div className="mt-2 flex justify-center sm:justify-start">
                                                        <span
                                                            className={`inline-flex items-center gap-2 text-xs font-semibold 
             ${presence.online
                                                                    ? "text-success"
                                                                    : presence.text === "Перевірка статусу..."
                                                                        ? "text-tertiary"
                                                                        : "text-danger"
                                                                }
                                                                `}
                                                        >
                                                            <span
                                                                className={`h-2 w-2 shrink-0 rounded-full 
                                                           ${presence.online
                                                                        ? "bg-emerald-500 dark:bg-success dark:shadow-[0_0_8px_rgba(74,222,128,0.5)]"
                                                                        : presence.text === "Перевірка статусу..."
                                                                            ? "bg-slate-300 dark:bg-tertiary"
                                                                            : "bg-red-400 dark:bg-danger"
                                                                    }
                                                                    
                                                                    `}
                                                            />

                                                            {presence.text}
                                                        </span>
                                                    </div>
                                                )}


                                                {cityName && showCity && (
                                                    <div className="mt-3 flex items-center justify-center gap-2 text-sm text-tertiary sm:justify-start">
                                                        <MapPin size={17} />
                                                        <span>{cityName}</span>
                                                    </div>
                                                )}

                                                {getJoinedDate(profile.createdAt) && (


                                                    <div className="mt-3 flex flex-col items-center gap-1.5 text-sm text-tertiary sm:mt-2 sm:flex-row sm:justify-start sm:gap-2">
                                                        {/* Мобільна версія */}
                                                        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:hidden">
                                                            <CalendarDays size={15} className="shrink-0 text-tertiary" />

                                                            <span className="text-xs font-medium text-tertiary">
                                                                На RBoard з {getJoinedDate(profile.createdAt)}
                                                            </span>

                                                            {getDaysOnRBoard(profile.createdAt) !== null && (
                                                                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent dark:bg-accent/10 dark:ring-1 dark:ring-inset dark:ring-accent/30">
                                                                    {getDaysOnRBoard(profile.createdAt)} дн.
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Версія для планшетів і комп'ютерів */}
                                                        <div className="hidden items-center gap-2 sm:flex">
                                                            <CalendarDays size={16} className="shrink-0" />

                                                            <span>
                                                                Реєстрація на платформі:{" "}
                                                                {getJoinedDate(profile.createdAt)}

                                                                {getDaysOnRBoard(profile.createdAt) !== null && (
                                                                    <>
                                                                        {" "}(
                                                                        <span className="text-accent">
                                                                            {getDaysOnRBoard(profile.createdAt)} дн.
                                                                        </span>
                                                                        )
                                                                    </>
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>


                                                )}


                                                {/* Рейтинг користувача */}
                                                <div className="mt-3 flex flex-col items-center gap-2 text-sm text-tertiary sm:items-start">

                                                    {/* Середній рейтинг */}
                                                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                                        <Star
                                                            size={16}
                                                            className="shrink-0 text-tertiary"
                                                        />

                                                        <span>Рейтинг:</span>

                                                        {reviewStats.loading ? (
                                                            <Skeleton className="h-4 w-28 rounded-lg" />
                                                        ) : (
                                                            <>
                                                                <div className="flex items-center gap-0.5">
                                                                    {[1, 2, 3, 4, 5].map((star) => {
                                                                        const fillPercent = Math.max(
                                                                            0,
                                                                            Math.min(
                                                                                100,
                                                                                (reviewStats.average - (star - 1)) * 100
                                                                            )
                                                                        );

                                                                        return (
                                                                            <div
                                                                                key={star}
                                                                                className="relative h-[17px] w-[17px]"
                                                                            >
                                                                                <Star
                                                                                    size={17}
                                                                                    className="fill-slate-100 text-slate-300 dark:fill-muted dark:text-border-strong"
                                                                                />

                                                                                <div
                                                                                    className="absolute inset-0 overflow-hidden"
                                                                                    style={{
                                                                                        width: `${fillPercent}%`,
                                                                                    }}
                                                                                >
                                                                                    <Star
                                                                                        size={17}
                                                                                        className="min-w-[17px] fill-amber-400 text-amber-400 dark:fill-warning dark:text-warning"
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>

                                                                <span className="font-medium text-accent">
                                                                    {reviewStats.average
                                                                        .toFixed(1)
                                                                        .replace(".", ",")}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>

                                                    {/* Кількість відгуків */}
                                                    {!reviewStats.loading && (
                                                        <div className="flex items-center justify-center gap-2 sm:justify-start">
                                                            <MessageSquareText
                                                                size={16}
                                                                className="shrink-0 text-tertiary"
                                                            />

                                                            <span>
                                                                Кількість відгуків:{" "}
                                                                <span className="font-medium text-accent">
                                                                    {reviewStats.count}
                                                                </span>
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>


                                                {/* Статистика оголошень користувача */}
                                                <ProfileListingStats
                                                    onOpenPartnerInquiry={handleOpenPartnerInquiry}
                                                    key={`${profileUid}-${isOwner}`}
                                                    profileUid={profileUid}
                                                    isOwner={isOwner}
                                                    showMessageButton={!isOwner}
                                                    adminChat={adminChat}
                                                    recipientProfile={profile}
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    {/* Інформація про користувача */}

                                    {profile.bio && (
                                        <section className="rounded-3xl border border-border bg-surface p-4 shadow-card sm:p-8">
                                            <h2 className="flex items-center gap-2 text-base font-medium text-primary sm:text-lg">
                                                <UserRound
                                                    className="h-[18px] w-[18px] shrink-0 text-accent sm:h-[21px] sm:w-[21px]"
                                                />
                                                Про мене
                                            </h2>

                                            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-secondary">
                                                {profile.bio}
                                            </p>
                                        </section>
                                    )}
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

                                    <ProfileContacts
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
