import { Link, useLocation } from "react-router-dom";

import {
    House,
    Search,
    Plus,
    Clapperboard,
    UserRound,
    ClipboardList,
    MessageCircle,
} from "lucide-react";

import { useCurrentUser } from "../../context/CurrentUserContext";
import { useChatNotifications } from "../../context/ChatNotificationsContext";

const VISIBLE_ROUTES = [
    "/",
    "/about",
    "/partners",
    "/contacts",
    "/help",
    "/rules",
    "/contest",
    "/fundraisers",
    "/user/listings",
    "/user/chats",
    "/user/profile",
    "/user/partner",
];

export default function MobileBottomNav() {
    const { pathname } = useLocation();

    const { currentUser, profile, status } = useCurrentUser();
    const { unreadCount } = useChatNotifications();

    const isHome =
        pathname === "/" ||
        pathname.startsWith("/category/");

    const isVisible =
        VISIBLE_ROUTES.includes(pathname) || isHome;

    const userMode = Boolean(currentUser);

    if (
        !isVisible ||
        status === "loading" ||
        profile?.role === "admin"
    ) {
        return null;
    }

    const feedPath = isHome ? pathname : "/";

    const homeItem = {
        label: "Головна",
        icon: House,
        to: "/",
        state: { mobileNavAction: "home" },
        active: isHome,
    };

    const addItem = {
        label: "Додати",
        icon: Plus,
        to: "/create-listing",
        central: true,
    };

    const items = userMode
        ? [
            homeItem,
            {
                label: "Мої",
                icon: ClipboardList,
                to: "/user/listings",
                active: pathname === "/user/listings",
            },
            addItem,
            {
                label: "Чати",
                icon: MessageCircle,
                to: "/user/chats",
                active: pathname === "/user/chats",
                count: unreadCount,
            },
            {
                label: "Профіль",
                icon: UserRound,
                to: "/user/profile",
                active: pathname === "/user/profile",
            },
        ]
        : [
            homeItem,
            {
                label: "Пошук",
                icon: Search,
                to: feedPath,
                state: { mobileNavAction: "search" },
            },
            addItem,
            {
                label: "Reels",
                icon: Clapperboard,
                to: feedPath,
                state: { mobileNavAction: "reels" },
            },
            {
                label: "Увійти",
                icon: UserRound,
                onClick: () => {
                    window.dispatchEvent(
                        new Event("rboard:open-login")
                    );
                },
            },
        ];

    return (
        <nav
            aria-label="Мобільна навігація"
            className="rboard-mobile-nav fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 shadow-elevated backdrop-blur-xl sm:hidden"
        >
            <div className="grid h-16 grid-cols-5 items-center px-2">

                {items.map((item) => {
                    const Icon = item.icon;

                    const className = `
                        flex h-full min-w-0 flex-col
                        items-center justify-center gap-1
                        rounded-xl transition-all duration-200
                        active:scale-95
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-accent
                        ${
                            item.active || item.central
                                ? "text-accent"
                                : "text-tertiary"
                        }
                    `;

                    const content = (
                        <>
                            <span
                                className={`
                                    relative flex items-center
                                    justify-center rounded-xl
                                    ${
                                        item.central
                                            ? "h-10 w-12 bg-brand text-on-brand shadow-lg"
                                            : item.active
                                                ? "h-8 w-12 bg-accent-soft"
                                                : "h-8 w-12"
                                    }
                                `}
                            >
                                <Icon
                                    size={item.central ? 25 : 22}
                                    strokeWidth={item.active ? 2.2 : 1.8}
                                />

                                {item.count > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-surface bg-brand px-1 text-[9px] font-bold text-on-brand">
                                        {item.count > 99
                                            ? "99+"
                                            : item.count}
                                    </span>
                                )}
                            </span>

                            <span
                                className={`text-[10px] leading-none ${
                                    item.active || item.central
                                        ? "font-bold"
                                        : "font-medium"
                                }`}
                            >
                                {item.label}
                            </span>
                        </>
                    );

                    return item.to ? (
                        <Link
                            key={item.label}
                            to={item.to}
                            state={item.state}
                            aria-current={
                                item.active ? "page" : undefined
                            }
                            className={className}
                        >
                            {content}
                        </Link>
                    ) : (
                        <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            className={className}
                        >
                            {content}
                        </button>
                    );
                })}

            </div>
        </nav>
    );
}