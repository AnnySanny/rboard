import {
    UserRound,
    Pencil,
} from "lucide-react";

import ProfileBio from "./ProfileBio";
import ProfileHeaderMetrics from "./ProfileHeaderMetrics";
const MobileProfileHeader = ({
    profile,
    isOwner,
    onEdit,
    showPresence,
    presence,
    reviewStats,
    daysOnRBoard,
    cityName,
    showCity,
}) => {
    const presenceLoading =
        presence?.text === "Перевірка статусу...";

    const presenceVisible =
        showPresence && !presenceLoading;

    const avatarBorder = !presenceVisible
        ? "border-accent-soft"
        : presence.online
            ? "border-emerald-500 dark:border-success"
            : "border-red-400 dark:border-danger";

    const statusColor = presenceLoading
        ? "text-tertiary"
        : presence.online
            ? "text-success"
            : "text-danger";

    return (
        <div className="w-full min-w-0 text-center sm:hidden">

            {/* Декоративний фон */}
            <div className="relative h-24 overflow-hidden rounded-2xl bg-gradient-to-br from-accent-soft via-muted to-accent-soft">

                <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-accent/10" />

                <div className="pointer-events-none absolute -bottom-20 -left-8 h-40 w-40 rounded-full bg-accent/10" />

                {/* Онлайн-статус */}
                {showPresence && (
                    <div className={`absolute left-3 top-4 flex items-center gap-1.5 text-[10px] font-semibold ${statusColor}`}>

                        <span
                            className={`h-2 w-2 rounded-full ${presenceLoading
                                ? "bg-slate-400"
                                : presence.online
                                    ? "bg-emerald-500"
                                    : "bg-red-400"
                                }`}
                        />

                        {presenceLoading
                            ? "Перевірка..."
                            : presence.text}

                    </div>
                )}

                {/* Редагування профілю */}
                {isOwner && (
                    <button
                        type="button"
                        onClick={onEdit}
                        aria-label="Редагувати профіль"
                        title="Редагувати профіль"
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface/90 text-accent shadow-card backdrop-blur transition hover:bg-accent-soft"
                    >
                        <Pencil size={18} />
                    </button>
                )}
            </div>

            {/* Аватар */}
            <div className={`relative z-10 mx-auto -mt-12 flex h-24 w-24 items-center justify-center rounded-full border-[3px] bg-surface p-1 ${avatarBorder}`}>

                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-muted">

                    {profile.avatarUrl ? (
                        <img
                            src={profile.avatarUrl}
                            alt="Фото профілю"
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <UserRound
                            size={40}
                            className="text-tertiary"
                        />
                    )}

                </div>
            </div>

            {/* Ім'я */}
            <h1 className="mt-3 break-words text-2xl font-black text-primary">
                {profile.login || "Користувач RBoard"}
            </h1>

            <ProfileBio
                key={profile.bio}
                bio={profile.bio}
                limit={140}
                className="mt-2"
            />

            <ProfileHeaderMetrics
                reviewStats={reviewStats}
                daysOnRBoard={daysOnRBoard}
                cityName={cityName}
                showCity={showCity}
            />
        </div>
    );
};

export default MobileProfileHeader;