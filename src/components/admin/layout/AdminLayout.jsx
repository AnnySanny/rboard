import { useEffect, useMemo, useState, useRef } from "react";
import {
    Outlet,
    useLocation,
    useNavigate,
} from "react-router-dom";
import AdminChatBadge from "./AdminChatBadge";

import {
    useChatNotifications,
} from "../../../context/ChatNotificationsContext";
import AdminNavbar from "./AdminNavbar";

const adminPages = {
    dashboard: {
        path: "/dashboard",
        title: "Панель керування",
    },

    listings: {
        path: "/dashboard/listings",
        title: "Оголошення",
    },
    "create-listing": {
        path: "/dashboard/admin-create-listing",
        title: "Додати оголошення",
    },
    site: {
        path: "/dashboard/site",
        title: "Головна сайту",
    },
    users: {
        path: "/dashboard/users",
        title: "Користувачі",
    },
    partners: {
        path: "/dashboard/partners",
        title: "Партнери",
    },
    contacts: {
        path: "/dashboard/contacts",
        title: "Зв’язок",
    },
    fundraisers: {
        path: "/dashboard/fundraisers",
        title: "Збори",
    },
    contest: {
        path: "/dashboard/contest",
        title: "Конкурс",
    },
    news: {
        path: "/dashboard/news",
        title: "Новини",
    },

    touristPlaces: {
        path: "/dashboard/tourist-places",
        title: "Тур-місця",
    },
    listingViews: {
        path: "/dashboard/listing-views",
        title: "Перегляди оголошень",
    },

    chats: {
        path: "/dashboard/chats",
        title: "Чати",
    },
    statistics: {
        path: "/dashboard/statistics",
        title: "Статистика",
    },
    finances: {
        path: "/dashboard/finances",
        title: "Фінанси",
    },
    logs: {
        path: "/dashboard/logs",
        title: "Логи системи",
    },
    utilities: {
        path: "/dashboard/utilities",
        title: "Утиліти",
    },
    databaseIndexes: {
    path: "/dashboard/database-indexes",
    title: "Індекси БД",
},
};
const getAdminPage = (pageKey) => {
    if (adminPages[pageKey]) {
        return adminPages[pageKey];
    }
    if (pageKey.startsWith("realEstateEdit:")) {
        const listingId = pageKey.slice(
            "realEstateEdit:".length
        );

        return {
            path: `/dashboard/listings/${encodeURIComponent(listingId)}/edit/real-estate`,
            title: "Редагування нерухомості",
        };
    }
    if (pageKey.startsWith("profile:")) {
        const uid = pageKey.slice("profile:".length);

        return {
            path: `/dashboard/users/${encodeURIComponent(uid)}`,
            title: "Профіль користувача",
        };
    }

    return null;
};
const AdminLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { unreadChatIds } = useChatNotifications();

    const unreadSupportCount = unreadChatIds.filter(
        (id) => id.startsWith("support_")
    ).length;
    const [sidebarPinned, setSidebarPinned] = useState(() => {
        return localStorage.getItem("rboard-admin-sidebar-pinned") === "true";
    });

    useEffect(() => {
        localStorage.setItem(
            "rboard-admin-sidebar-pinned",
            String(sidebarPinned)
        );
    }, [sidebarPinned]);
    const [openTabs, setOpenTabs] = useState([
        "dashboard",
    ]);
    const tabsContainerRef = useRef(null);

    const draggedTabRef = useRef(null);
    const suppressTabClickRef = useRef(false);
    const [draggedTab, setDraggedTab] = useState(null);


    // Початок перетягування вкладки

    const handleTabDragStart = (event) => {

        if (event.button !== 0 || event.pointerType !== "mouse") {
            return;
        }

        suppressTabClickRef.current = false;

        if (event.target.closest("[data-tab-close]")) {
            return;
        }

        const tab = event.target.closest("[data-admin-tab-key]");

        if (!tab) return;

        const rect = tab.getBoundingClientRect();

        draggedTabRef.current = {
            pageKey: tab.dataset.adminTabKey,
            pointerId: event.pointerId,
            startX: event.clientX,
            offsetX: event.clientX - rect.left - rect.width / 2,
            started: false,
        };
    };


    // Завершення перетягування вкладки

    const handleTabDragEnd = (event) => {

        const drag = draggedTabRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        draggedTabRef.current = null;

        setDraggedTab(null);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {

            event.currentTarget.releasePointerCapture(event.pointerId);

        }
    };


    // Переміщення вкладки

    const handleTabDragMove = (event) => {

        const drag = draggedTabRef.current;

        const container = tabsContainerRef.current;

        if (!drag || !container || drag.pointerId !== event.pointerId) {
            return;
        }

        if (!(event.buttons & 1)) {

            handleTabDragEnd(event);

            return;
        }

        if (!drag.started) {

            if (Math.abs(event.clientX - drag.startX) < 6) {
                return;
            }

            drag.started = true;

            suppressTabClickRef.current = true;

            setDraggedTab(drag.pageKey);

            container.setPointerCapture(event.pointerId);
        }

        event.preventDefault();

        const containerRect = container.getBoundingClientRect();

        // Прокручування біля країв панелі

        if (event.clientX < containerRect.left + 35) {

            container.scrollLeft -= 15;

        } else if (event.clientX > containerRect.right - 35) {

            container.scrollLeft += 15;

        }

        const tabs = Array.from(
            container.querySelectorAll("[data-admin-tab-key]")
        );

        const draggedCenter = event.clientX - drag.offsetX;

        let targetIndex = 0;

        tabs.forEach((tab) => {

            if (tab.dataset.adminTabKey === drag.pageKey) {
                return;
            }

            const rect = tab.getBoundingClientRect();

            const center = rect.left + rect.width / 2;

            if (draggedCenter > center) {

                targetIndex += 1;

            }

        });

        setOpenTabs((previous) => {

            const currentIndex = previous.indexOf(drag.pageKey);

            if (
                currentIndex === -1 ||
                currentIndex === targetIndex
            ) {
                return previous;
            }

            const next = [...previous];

            next.splice(currentIndex, 1);

            next.splice(targetIndex, 0, drag.pageKey);

            return next;

        });

    };
    const activePageKey = useMemo(() => {
        const realEstateEditMatch = location.pathname.match(
            /^\/dashboard\/listings\/([^/]+)\/edit\/real-estate\/?$/
        );

        if (realEstateEditMatch) {
            return `realEstateEdit:${decodeURIComponent(realEstateEditMatch[1])}`;
        }
        const profileMatch = location.pathname.match(
            /^\/dashboard\/users\/([^/]+)\/?$/
        );

        if (profileMatch) {
            return `profile:${decodeURIComponent(profileMatch[1])}`;
        }

        if (
            location.pathname.startsWith(
                "/dashboard/listings/"
            )
        ) {
            return "listings";
        }

        const currentPage = Object.entries(
            adminPages
        ).find(
            ([, page]) => page.path === location.pathname
        );

        return currentPage?.[0] || "dashboard";
    }, [location.pathname]);

    /*
     * Якщо користувач потрапив на сторінку
     * напряму або через браузер — автоматично
     * додаємо її у відкриті вкладки.
     */
    useEffect(() => {
        setOpenTabs((currentTabs) => {
            if (
                currentTabs.includes(
                    activePageKey
                )
            ) {
                return currentTabs;
            }

            return [
                ...currentTabs,
                activePageKey,
            ];
        });
    }, [activePageKey]);

    /*
     * Відкрити вкладку
     */
    const openTab = (pageKey) => {
        const page =
            adminPages[pageKey];

        if (!page) {
            return;
        }

        setOpenTabs((currentTabs) => {
            if (
                currentTabs.includes(
                    pageKey
                )
            ) {
                return currentTabs;
            }

            return [
                ...currentTabs,
                pageKey,
            ];
        });

        navigate(page.path);
    };

    /*
     * Закрити вкладку
     */
    const closeTab = (pageKey) => {
        setOpenTabs((currentTabs) => {
            const tabIndex =
                currentTabs.indexOf(
                    pageKey
                );

            if (tabIndex === -1) {
                return currentTabs;
            }

            const newTabs =
                currentTabs.filter(
                    (tab) =>
                        tab !== pageKey
                );

            /*
             * Не дозволяємо закрити
             * останню вкладку
             */
            if (newTabs.length === 0) {
                navigate("/dashboard");

                return ["dashboard"];
            }

            /*
             * Якщо закриваємо активну вкладку,
             * переходимо на сусідню.
             */
            if (
                pageKey ===
                activePageKey
            ) {
                const nextTab =
                    newTabs[tabIndex] ||
                    newTabs[
                    tabIndex - 1
                    ] ||
                    "dashboard";

                const nextPage = getAdminPage(nextTab);

                navigate(nextPage?.path || "/dashboard");
            }

            return newTabs;
        });
    };

    /*
     * Просто активувати існуючу вкладку
     */
    const activateTab = (pageKey) => {
        const page = getAdminPage(pageKey);

        if (!page) {
            return;
        }

        navigate(page.path);
    };

    return (
        <div className="min-h-screen bg-page">
            <AdminNavbar
                unreadChatCount={unreadSupportCount}
                onOpenTab={openTab}
                sidebarPinned={sidebarPinned}
                onToggleSidebarPin={() =>
                    setSidebarPinned((previous) => !previous)
                }
            />

            <main
                className={`min-w-0 transition-[margin-left] duration-200 ease-out motion-reduce:transition-none ${sidebarPinned
                    ? "lg:ml-64"
                    : "lg:ml-20"
                    }`}
            >
                {/* ========================= */}
                {/* ВКЛАДКИ */}
                {/* ========================= */}

                <div className="sticky top-0 z-30 hidden border-b border-border bg-surface lg:block">
                    <div
                        ref={tabsContainerRef}
                        onPointerDown={handleTabDragStart}
                        onPointerMove={handleTabDragMove}
                        onPointerUp={handleTabDragEnd}
                        onPointerCancel={handleTabDragEnd}
                        onLostPointerCapture={handleTabDragEnd}
                        onClickCapture={(event) => {

                            if (suppressTabClickRef.current && event.detail !== 0) {

                                event.preventDefault();
                                event.stopPropagation();

                                suppressTabClickRef.current = false;
                            }
                        }}
                        onPointerLeave={(event) => {

                            if (!draggedTabRef.current?.started) {

                                handleTabDragEnd(event);
                            }
                        }}
                        className={`flex h-12 select-none items-end overflow-x-auto px-3 sm:px-5 ${draggedTab
                            ? "cursor-grabbing [&_button]:cursor-grabbing"
                            : ""
                            }`}
                    >
                        {openTabs.map(
                            (pageKey) => {
                                const page = getAdminPage(pageKey);

                                if (!page) {
                                    return null;
                                }

                                const isActive =
                                    pageKey ===
                                    activePageKey;


                                return (
                                    <div
                                        key={pageKey}
                                        data-admin-tab-key={pageKey}
                                        title="Затисніть ЛКМ\ПКМ для переміщення вкладки"
                                        className={`
    group flex h-10 w-[160px] shrink-0
    select-none items-center border-r border-border
    ${isActive
                                                ? "border-t-2 border-t-accent bg-muted"
                                                : "bg-surface"
                                            }
    ${draggedTab === pageKey
                                                ? "opacity-70 ring-2 ring-inset ring-accent"
                                                : ""
                                            }
`}
                                    >
                                        {/* Назва вкладки */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                activateTab(
                                                    pageKey
                                                )
                                            }
                                            className={`flex min-w-0 flex-1 items-center px-4 text-left text-sm font-semibold transition ${isActive
                                                ? "text-primary"
                                                : "text-tertiary hover:text-primary"
                                                }`}
                                        >
                                            <span className="truncate">
                                                {page.title}
                                            </span>

                                            {pageKey === "chats" && (
                                                <AdminChatBadge
                                                    count={unreadSupportCount}
                                                    className="ml-2"
                                                />
                                            )}
                                        </button>

                                        {/* Закрити */}
                                        <button
                                            type="button"

                                            onClick={(
                                                event
                                            ) => {
                                                event.stopPropagation();

                                                closeTab(
                                                    pageKey
                                                );
                                            }}
                                            className="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-tertiary opacity-0 transition hover:bg-hover hover:text-secondary group-hover:opacity-100"
                                            aria-label={`Закрити ${page.title}`}
                                        >
                                            <span className="text-lg leading-none">
                                                ×
                                            </span>
                                        </button>
                                    </div>
                                );
                            }
                        )}
                    </div>
                </div>

                {/* ========================= */}
                {/* КОНТЕНТ */}
                {/* ========================= */}

                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;