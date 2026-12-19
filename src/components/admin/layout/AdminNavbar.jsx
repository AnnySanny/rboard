import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import ThemeSwitcher from "../../ui/ThemeSwitcher";
import {
    LayoutDashboard,
    List,
    PlusCircle,
    Users,
    MessageSquare,
    Newspaper,
    ScrollText,
    LogOut,
    Menu,
    X,
    MapPinned,
    ChartNoAxesCombined,
    House,
    HandCoins,
    Eye,
    MessagesSquare,
    Trophy,
    Wallet,
    Handshake,
    Pin,
    PinOff,
    Wrench,
    Database,
} from "lucide-react";
import AdminChatBadge from "./AdminChatBadge";
import Swal from "sweetalert2";

import { auth } from "../../../firebase";

const menuItems = [
    {
        key: "dashboard",
        to: "/dashboard",
        title: "Головна",
        icon: LayoutDashboard,
    },
    {
        key: "listings",
        to: "/dashboard/listings",
        title: "Оголошення",
        icon: List,
    },
    {
        key: "site",
        to: "/dashboard/site",
        title: "Головна сайту",
        icon: House,
    },
    {
        key: "create-listing",
        to: "/dashboard/admin-create-listing",
        title: "Додати оголошення",
        icon: PlusCircle,
    },
    {
        key: "users",
        to: "/dashboard/users",
        title: "Користувачі",
        icon: Users,
    },
    {
        key: "partners",
        to: "/dashboard/partners",
        title: "Партнери",
        icon: Handshake,
    },
    {
        key: "contacts",
        to: "/dashboard/contacts",
        title: "Зв’язок",
        icon: MessageSquare,
    },
    {
        key: "fundraisers",
        to: "/dashboard/fundraisers",
        title: "Збір",
        icon: HandCoins,
    },
    {
        key: "contest",
        to: "/dashboard/contest",
        title: "Конкурс",
        icon: Trophy,
    },
    {
        key: "news",
        to: "/dashboard/news",
        title: "Новини",
        icon: Newspaper,
    },
    {
        key: "touristPlaces",
        to: "/dashboard/tourist-places",
        title: "Тур-місця",
        icon: MapPinned,
    },
    {
        key: "listingViews",
        to: "/dashboard/listing-views",
        title: "Перегляди оголошень",
        icon: Eye,
    },
    {
        key: "chats",
        to: "/dashboard/chats",
        title: "Чати",
        icon: MessagesSquare,
    },
    {
        key: "statistics",
        to: "/dashboard/statistics",
        title: "Статистика",
        icon: ChartNoAxesCombined,
    },
    {
        key: "finances",
        to: "/dashboard/finances",
        title: "Фінанси",
        icon: Wallet,
    },
    {
        key: "logs",
        to: "/dashboard/logs",
        title: "Логи системи",
        icon: ScrollText,
    },
    {
        key: "utilities",
        to: "/dashboard/utilities",
        title: "Утиліти",
        icon: Wrench,
    },
    {
        key: "databaseIndexes",
        to: "/dashboard/database-indexes",
        title: "Індекси БД",
        icon: Database,
    },
];
const menuGroups = [
    {
        title: "Основне",
        items: [
            "dashboard",
            "site",
        ],
    },
    {
        title: "Оголошення",
        items: [
            "listings",
            "create-listing",
        ],
    },
    {
        title: "Користувачі та комунікація",
        items: [
            "users",
            "partners",
            "contacts",
            "chats",
        ],
    },
    {
        title: "Контент та активності",
        items: [
            "news",
            "touristPlaces",
            "fundraisers",
            "contest",
        ],
    },
    {
        title: "Аналітика та управління",
        items: [
            "listingViews",
            "statistics",
            "finances",
            "logs",
        ],
    },
    {
        title: "Утиліти",
        items: [
            "utilities",
            "databaseIndexes",
        ],
    },
    {
        title: "Налаштування",
        items: [],
        showThemeSwitcher: true,
    },
];
const AdminNavbar = ({
    onOpenTab,
    sidebarPinned = false,
    onToggleSidebarPin,
    unreadChatCount = 0,
}) => {
    const navigate = useNavigate();
    const location = useLocation();

    const [mobileMenuOpen, setMobileMenuOpen] =
        useState(false);
    const [sidebarHovered, setSidebarHovered] = useState(false);

    const sidebarExpanded = sidebarPinned || sidebarHovered;
    const handleNavigation = (pageKey) => {
        if (onOpenTab) {
            onOpenTab(pageKey);
        }

        setMobileMenuOpen(false);
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);

            navigate("/", {
                replace: true,
            });
        } catch (error) {
            console.error(
                "Помилка виходу:",
                error
            );

            Swal.fire({
                background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
                toast: true,
                position: "top-end",
                icon: "error",
                title:
                    "Не вдалося вийти із системи",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
        }
    };

    const isActive = (pageKey) => {
        const item = menuItems.find(
            (menuItem) => menuItem.key === pageKey
        );

        if (!item) {
            return false;
        }

        if (pageKey === "listings") {
            return (
                location.pathname === item.to ||
                location.pathname.startsWith(`${item.to}/`)
            );
        }

        return location.pathname === item.to;
    };
    const renderNavigation = (expanded = true, desktop = false) => (
        <div className="space-y-3">

            {menuGroups.map((group, index) => (
                <div
                    key={group.title}
                    className={
                        index > 0
                            ? "border-t border-border pt-3"
                            : ""
                    }
                >

                    {/* Назва розділу */}

                    <p
                        className={`mb-1.5 h-4 truncate whitespace-nowrap px-3 text-[10px] font-semibold uppercase tracking-wider text-tertiary ${expanded ? "" : "invisible"
                            }`}
                    >
                        {group.title}
                    </p>

                    {/* Сторінки розділу */}

                    <div className="space-y-0.5">

                        {group.items.map((pageKey) => {

                            const item = menuItems.find(
                                (menuItem) => menuItem.key === pageKey
                            );

                            if (!item) return null;

                            const Icon = item.icon;
                            const active = isActive(item.key);
                            const chatCount =
                                item.key === "chats"
                                    ? unreadChatCount
                                    : 0;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() =>
                                        handleNavigation(item.key)
                                    }
                                    title={item.title}
                                    aria-label={item.title}
                                    aria-current={
                                        active ? "page" : undefined
                                    }
                                    className={`group flex h-10 w-full items-center overflow-hidden rounded-xl text-left text-[13px] font-medium transition-colors duration-200 ${desktop
                                        ? ""
                                        : "gap-3 px-3"
                                        } ${active
                                            ? "bg-brand text-on-brand shadow-card"
                                            : "text-secondary hover:bg-muted hover:text-primary"
                                        }`}
                                >

                                    <span
                                        className={`flex shrink-0 items-center justify-center ${desktop
                                            ? "w-[62px]"
                                            : "w-[18px]"
                                            }`}
                                    >

                                        <span className="relative inline-flex">

                                            <Icon
                                                strokeWidth={1.8}
                                                className={`h-[18px] w-[18px] shrink-0 transition-colors ${active
                                                    ? "text-on-brand"
                                                    : "text-tertiary group-hover:text-accent"
                                                    }`}
                                            />

                                            {!expanded && (
                                                <AdminChatBadge
                                                    count={chatCount}
                                                    compact
                                                    onBrand={active}
                                                    className="absolute -right-1 -top-1"
                                                />
                                            )}

                                        </span>

                                    </span>

                                    <span
                                        aria-hidden={!expanded}
                                        className={`min-w-0 flex-1 truncate whitespace-nowrap pr-3 transition-opacity duration-150 ${expanded
                                            ? "opacity-100"
                                            : "opacity-0"
                                            }`}
                                    >
                                        {item.title}
                                    </span>
                                    {expanded && (
                                        <AdminChatBadge
                                            count={chatCount}
                                            onBrand={active}
                                            className={desktop ? "mr-3" : ""}
                                        />
                                    )}
                                </button>
                            );
                        })}

                    </div>

                </div>
            ))}

            {/* Налаштування */}

            <div className="flex w-full justify-center">

                <ThemeSwitcher mobile={expanded} />

            </div>


        </div>
    );
    return (
        <>


            <aside
                onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                        setSidebarHovered(true);
                    }
                }}
                onPointerLeave={() => setSidebarHovered(false)}
                className={`fixed inset-y-0 left-0 z-40 hidden overflow-hidden border-r border-border bg-surface transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none lg:flex lg:flex-col ${sidebarExpanded ? "w-64" : "w-20"
                    } ${sidebarExpanded && !sidebarPinned
                        ? "shadow-elevated"
                        : ""
                    }`}
            >

                {/* Логотип та закріплення */}

                <div
                    className={`flex h-16 shrink-0 items-center border-b border-border ${sidebarExpanded
                        ? "justify-between gap-3 px-4"
                        : "justify-center"
                        }`}
                >

                    {sidebarExpanded && (
                        <div className="min-w-0 whitespace-nowrap">

                            <div className="text-xl font-black tracking-tight text-primary">
                                RBoard
                            </div>

                            <div className="text-xs font-medium text-tertiary">
                                Адміністративна панель
                            </div>

                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onToggleSidebarPin}
                        aria-pressed={sidebarPinned}
                        aria-label={
                            sidebarPinned
                                ? "Відкріпити меню"
                                : "Закріпити меню"
                        }
                        title={
                            sidebarPinned
                                ? "Відкріпити меню"
                                : "Закріпити меню"
                        }
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${sidebarPinned
                            ? "border-accent-border bg-accent-soft text-accent"
                            : "border-border text-tertiary hover:bg-muted hover:text-accent"
                            }`}
                    >

                        {sidebarPinned ? (
                            <PinOff size={18} strokeWidth={1.8} />
                        ) : (
                            <Pin size={18} strokeWidth={1.8} />
                        )}

                    </button>

                </div>

                {/* Навігація */}

                <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                    {renderNavigation(sidebarExpanded, true)}

                </nav>

                {/* Вихід */}

                <div className="shrink-0 border-t border-border p-2">

                    <button
                        type="button"
                        onClick={handleLogout}
                        title="Вийти"
                        aria-label="Вийти"
                        className="flex h-12 w-full items-center overflow-hidden rounded-xl border border-danger-border bg-danger-soft text-sm font-bold text-danger transition hover:bg-danger/15"
                    >

                        <span className="flex w-[60px] shrink-0 items-center justify-center">

                            <LogOut
                                size={20}
                                strokeWidth={1.8}
                            />

                        </span>

                        <span
                            className={`whitespace-nowrap transition-opacity duration-150 ${sidebarExpanded
                                ? "opacity-100"
                                : "opacity-0"
                                }`}
                        >
                            Вийти
                        </span>

                    </button>

                </div>

            </aside>

            {/* ============================= */}
            {/* MOBILE HEADER */}
            {/* ============================= */}

            <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
                <div>
                    <div className="text-lg font-black tracking-tight text-primary">
                        RBoard
                    </div>

                    <div className="text-[10px] font-medium text-tertiary">
                        Адмін-панель
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() =>
                        setMobileMenuOpen(
                            (value) => !value
                        )
                    }
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border text-secondary transition hover:bg-hover"
                    aria-label={
                        mobileMenuOpen
                            ? "Закрити меню"
                            : "Відкрити меню"
                    }
                    aria-expanded={mobileMenuOpen}
                >
                    {mobileMenuOpen ? (
                        <X className="h-5 w-5" />
                    ) : (
                        <Menu className="h-5 w-5" />
                    )}
                    {!mobileMenuOpen && (
                        <AdminChatBadge
                            count={unreadChatCount}
                            compact
                            className="absolute right-1.5 top-1.5"
                        />
                    )}
                </button>
            </header>

            {/* ============================= */}
            {/* MOBILE MENU */}
            {/* ============================= */}

            {mobileMenuOpen && (
                <div
                    className="fixed inset-x-0 top-16 z-40 flex max-h-[calc(100vh-4rem)] flex-col overflow-hidden border-b border-border bg-surface p-4 shadow-elevated lg:hidden"
                    style={{ maxHeight: "calc(100dvh - 4rem)" }}
                >
                    <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain managed-listing-scroll pr-1">
                        {renderNavigation()}
                    </nav>

                    {/* Mobile logout */}
                    <div className="mt-3 shrink-0 border-t border-border bg-surface pt-3 pb-[env(safe-area-inset-bottom)]">
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-xl border border-danger-border bg-danger-soft/70 px-3 py-2.5 text-left text-[13px] font-medium text-danger transition hover:border-danger-border hover:bg-danger/15"
                        >
                            <LogOut
                                className="h-[18px] w-[18px] shrink-0"
                                strokeWidth={1.8}
                            />

                            Вийти
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default AdminNavbar;