import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";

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
} from "lucide-react";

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
];
const AdminNavbar = ({ onOpenTab }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const [mobileMenuOpen, setMobileMenuOpen] =
        useState(false);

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
    const renderNavigation = () => (
        <div className="space-y-3">
            {menuGroups.map((group, index) => (
                <div
                    key={group.title}
                    className={
                        index > 0
                            ? "border-t border-slate-200/80 pt-3"
                            : ""
                    }
                >
                    {/* Назва розділу */}

                    <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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

                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() =>
                                        handleNavigation(item.key)
                                    }
                                    aria-current={
                                        active ? "page" : undefined
                                    }
                                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-200 ${active
                                        ? "bg-[#2861ed] text-white shadow-sm"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                                        }`}
                                >
                                    <Icon
                                        strokeWidth={1.8}
                                        className={`h-[18px] w-[18px] shrink-0 transition-colors ${active
                                            ? "text-white"
                                            : "text-slate-400 group-hover:text-[#2861ed]"
                                            }`}
                                    />

                                    <span className="leading-snug">
                                        {item.title}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
    return (
        <>


            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:flex lg:flex-col">
                {/* Logo */}
                <div className="flex h-16 shrink-0 items-center border-b border-slate-200 px-6">
                    <div>
                        <div className="text-xl font-black tracking-tight text-slate-950">
                            RBoard
                        </div>

                        <div className="text-xs font-medium text-slate-400">
                            Адміністративна панель
                        </div>
                    </div>
                </div>

                {/* Navigation */}

                <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
                    {renderNavigation()}
                </nav>

                {/* Logout */}
                <div className="shrink-0 border-t border-slate-200 p-4">
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:border-red-300 hover:bg-red-100"
                    >
                        <LogOut className="h-5 w-5 shrink-0" />

                        Вийти
                    </button>
                </div>
            </aside>

            {/* ============================= */}
            {/* MOBILE HEADER */}
            {/* ============================= */}

            <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
                <div>
                    <div className="text-lg font-black tracking-tight text-slate-950">
                        RBoard
                    </div>

                    <div className="text-[10px] font-medium text-slate-400">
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
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100"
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
                </button>
            </header>

            {/* ============================= */}
            {/* MOBILE MENU */}
            {/* ============================= */}

            {mobileMenuOpen && (
                <div
                    className="fixed inset-x-0 top-16 z-40 flex max-h-[calc(100vh-4rem)] flex-col overflow-hidden border-b border-slate-200 bg-white p-4 shadow-lg lg:hidden"
                    style={{ maxHeight: "calc(100dvh - 4rem)" }}
                >
                    <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                        {renderNavigation()}
                    </nav>

                    {/* Mobile logout */}
                    <div className="mt-3 shrink-0 border-t border-slate-100 bg-white pt-3 pb-[env(safe-area-inset-bottom)]">
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-xl border border-red-100 bg-red-50/70 px-3 py-2.5 text-left text-[13px] font-medium text-red-600 transition hover:border-red-200 hover:bg-red-100"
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