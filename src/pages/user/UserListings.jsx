import {
    useEffect,
    useRef,
    useState,
} from "react";
import {
    getCachedListings,
} from "../../utils/cache/userListingsCache";
import {
    collection,
    doc,
    getDoc,
    getDocsFromServer,
    query,
    where,
    orderBy,
    startAfter,
    documentId,
} from "firebase/firestore";

import Swal from "sweetalert2";
import UserListingsStatistics from "../../components/listings/management/UserListingsStatistics";
import ListingsViewSwitcher from "../../components/ui/ListingsViewSwitcher";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import { useContest } from "../../context/ContestContext";
import {
    auth,
    db,
} from "../../firebase";
import {
    onAuthStateChanged,
} from "firebase/auth";
import UserManagedListingCard from "../../components/listings/management/UserManagedListingCard";
import UserManagedListingsTable from "../../components/listings/management/UserManagedListingsTable";
import UserManagedListingDetailsModal from "../../components/listings/management/UserManagedListingDetailsModal";


import UserFilterBar from "../../components/ui/UserFilterBar";

import useUserListings from "../../hooks/useUserListings";

import {
    MIN_SEARCH_LENGTH,
} from "../../utils/listings/userListingsQuery";

import {
    normalizeSearchText,
} from "../../utils/listings/listingSearch";


const LISTING_TYPES = [
    "Усі типи",
    "Продаж",
    "Купівля",
    "Оренда",
    "Послуга",
    "Робота",
    "Питання",
    "Обмін",
    "Віддам безкоштовно",
    "Загублено / знайдено",
    "Подія",
    "Оголошення громади",
    "Інше",
];

const STATUS_OPTIONS = [
    {
        value: "all",
        label: "Усі статуси",
    },
    {
        value: "approved",
        label: "Опубліковані",
    },
    {
        value: "pending",
        label: "На перевірці",
    },
    {
        value: "cancelled",
        label: "Відхилені",
    },
];

const normalizeListing = (document) => {
    const data = document.data();

    return {
        ...data,

        id: document.id,

        title: data.title || "",

        comment: data.comment || "",

        type: data.type || "Інше",

        authorName: data.authorName || "",

        contact:
            data.contactOriginal ||
            data.contact ||
            "",

        contactOriginal:
            data.contactOriginal || "",

        additionalContacts:
            data.additionalContacts &&
                typeof data.additionalContacts === "object"
                ? data.additionalContacts
                : {},

        additionalLinks:
            Array.isArray(data.additionalLinks)
                ? data.additionalLinks
                : [],

        city: data.city || null,

        street: data.street || "",

        status: data.status || "pending",

        views: Number(data.views ?? 0),

        createdAt: data.createdAt || null,

        expiresAt: data.expiresAt || null,

        images: Array.isArray(data.images)
            ? data.images
            : [],
    };
};
const UserListings = () => {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();

    const [colorItems, setColorItems] = useState(() => {
        const items = Array.from({ length: 15 }, (_, index) => ({
            id: index,
            hue: index * 24,
        }));

        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [items[i], items[j]] = [items[j], items[i]];
        }

        return items;
    });

    const handleColorItem = async (item) => {
        if (
            !canCollectBoots ||
            hasFound("c9m4r7v2k8") ||
            claimingBootId
        ) {
            return;
        }

        if (item.hue === 0) {
            await claimItem("c9m4r7v2k8");
            return;
        }

        setColorItems((previous) =>
            previous.filter((element) => element.id !== item.id)
        );
    };

    // АВТОРИЗАЦІЯ ТА ПАРТНЕРСТВО

    const [uid, setUid] =
        useState(null);

    const [authLoading, setAuthLoading] =
        useState(true);

    const [authError, setAuthError] =
        useState("");

    const [partnerType, setPartnerType] =
        useState("");

    const [productCategories, setProductCategories] =
        useState([]);


    // ПОШУК ТА ФІЛЬТРИ

    const [search, setSearch] =
        useState("");

    const [typeFilter, setTypeFilter] =
        useState("Усі типи");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [sortOrder, setSortOrder] =
        useState("newest");

    const [partnerFilterValues, setPartnerFilterValues] =
        useState({});


    // ІНТЕРФЕЙС

    const [deletingId, setDeletingId] =
        useState(null);

    const [selectedListingId, setSelectedListingId] =
        useState(null);

    const [showStatistics, setShowStatistics] =
        useState(false);
    const [listingsViewMode, setListingsViewMode] =
        useState(() => {

            try {

                const savedMode = localStorage.getItem(
                    "rboard:user-listings:view-mode"
                );

                return savedMode === "table"
                    ? "table"
                    : "cards";

            } catch {

                return "cards";
            }
        });
    useEffect(() => {

        try {

            localStorage.setItem(
                "rboard:user-listings:view-mode",
                listingsViewMode
            );

        } catch {

            // localStorage може бути недоступним
        }

    }, [listingsViewMode]);
    // СТАТИСТИКА

    const statisticsCacheRef = useRef(null);

    const [statisticsData, setStatisticsData] =
        useState(null);

    const [statisticsError, setStatisticsError] =
        useState("");

    const [statisticsVersion, setStatisticsVersion] =
        useState(0);


    // ЗМІНА ПАРТНЕРСЬКОГО ФІЛЬТРА

    const handlePartnerFilterChange = (
        filterId,
        value
    ) => {

        setPartnerFilterValues((previous) => {

            const next = {
                ...previous,
            };

            if (value === "all") {
                delete next[filterId];
            } else {
                next[filterId] = value;
            }

            return next;
        });
    };


    // СКИДАННЯ ФІЛЬТРІВ

    const resetFilters = () => {

        setSearch("");
        setTypeFilter("Усі типи");
        setStatusFilter("all");
        setSortOrder("newest");
        setPartnerFilterValues({});
    };


    // ВИЗНАЧЕННЯ ПОТОЧНОГО КОРИСТУВАЧА

    useEffect(() => {

        let active = true;

        let authVersion = 0;

        const unsubscribeAuth =
            onAuthStateChanged(
                auth,

                async (currentUser) => {

                    const version = ++authVersion;


                    // Скидання попередньої сесії

                    setUid(
                        currentUser?.uid || null
                    );

                    setAuthLoading(Boolean(currentUser));

                    setAuthError(
                        currentUser
                            ? ""
                            : "Не вдалося визначити користувача."
                    );

                    setSearch("");
                    setTypeFilter("Усі типи");
                    setStatusFilter("all");
                    setSortOrder("newest");

                    setPartnerType("");
                    setProductCategories([]);
                    setPartnerFilterValues({});

                    setDeletingId(null);
                    setSelectedListingId(null);

                    setShowStatistics(false);
                    setStatisticsData(null);
                    setStatisticsError("");

                    statisticsCacheRef.current = null;


                    if (!currentUser) {
                        return;
                    }


                    const isCurrentUser = () =>
                        active &&
                        version === authVersion &&
                        auth.currentUser?.uid ===
                        currentUser.uid;


                    try {

                        // Отримання спеціалізації

                        const userSnapshot =
                            await getDoc(
                                doc(
                                    db,
                                    "users",
                                    currentUser.uid
                                )
                            );

                        if (!isCurrentUser()) {
                            return;
                        }

                        const userData =
                            userSnapshot.data();

                        const currentPartnerType =
                            userData?.partner === true &&
                                typeof userData?.partnerType ===
                                "string"

                                ? userData.partnerType

                                : "";


                        setPartnerType(
                            currentPartnerType
                        );


                        // Категорії магазину

                        if (
                            currentPartnerType !== "retail"
                        ) {
                            return;
                        }


                        const categoriesSnapshot =
                            await getDocsFromServer(
                                query(
                                    collection(
                                        db,
                                        "partners",
                                        currentUser.uid,
                                        "categories"
                                    ),

                                    where(
                                        "active",
                                        "==",
                                        true
                                    )
                                )
                            );


                        if (!isCurrentUser()) {
                            return;
                        }


                        setProductCategories(
                            categoriesSnapshot.docs.map(
                                (item) => ({
                                    id: item.id,
                                    name: item.data().name,
                                })
                            )
                        );

                    } catch (error) {

                        if (!isCurrentUser()) {
                            return;
                        }

                        console.error(
                            "Не вдалося завантажити дані партнерства:",
                            error
                        );

                        setAuthError(
                            "Не вдалося перевірити статус користувача."
                        );

                    } finally {

                        if (isCurrentUser()) {
                            setAuthLoading(false);
                        }

                    }
                }
            );


        return () => {

            active = false;

            authVersion++;

            unsubscribeAuth();
        };

    }, []);


    // ЗАВАНТАЖЕННЯ ОГОЛОШЕНЬ

    const {

        listings,

        hasMore,

        loading: listingsLoading,

        loadingMore,

        loadError: listingsLoadError,

        loadMoreError,

        isSearchPending,

        isDefaultQuery,

        loadMore,

        retry,

        removeListing,

        reload,

    } = useUserListings({

        uid: authLoading || authError ? null : uid,

        search,

        typeFilter,

        statusFilter,

        sortOrder,

        partnerType,
        includePartnerListings: Boolean(partnerType),
        partnerFilterValues,

        normalizeListing,

    });


    const loading =
        authLoading || listingsLoading;


    const loadError =
        authError || listingsLoadError;


    // Зберігаємо наявні назви змінних,
    // щоб не переписувати розмітку карток

    const filteredListings = listings.filter(
        (listing) =>
            Boolean(partnerType) ||
            listing.listingKind !== "partner"
    );

    const visibleListings = filteredListings;

    const canLoadMore = hasMore;
    const selectedListing =
        visibleListings.find(
            (listing) =>
                listing.id === selectedListingId
        ) || null;

    // ПАГІНАЦІЯ

    const handleLoadMore = () => {

        if (
            loading ||
            loadingMore ||
            isSearchPending
        ) {
            return;
        }

        loadMore();
    };


    // МІНІМАЛЬНА ДОВЖИНА ПОШУКУ

    const hasShortSearch =
        Boolean(search.trim()) &&
        !normalizeSearchText(search)
            .split(" ")
            .some(
                (word) =>
                    word.length >= MIN_SEARCH_LENGTH
            );


    // НЕЗАЛЕЖНЕ ЗАВАНТАЖЕННЯ СТАТИСТИКИ

    useEffect(() => {

        if (
            !showStatistics ||
            !uid ||
            authLoading ||
            authError
        ) {
            return;
        }


        let active = true;


        const isCurrentUser = () =>
            active &&
            auth.currentUser?.uid === uid;


        const loadStatistics = async () => {

            setStatisticsError("");


            // Використовуємо наявний кеш статистики

            const cachedStatistics =
                statisticsCacheRef.current;


            if (

                cachedStatistics?.uid === uid &&

                Date.now() -
                cachedStatistics.cachedAt <
                5 * 60 * 1000

            ) {

                setStatisticsData(
                    cachedStatistics
                );

                return;
            }


            statisticsCacheRef.current = null;

            setStatisticsData(null);


            try {

                // Перевіряємо кеш усіх оголошень,
                // незалежно від активних фільтрів

                const cached = getCachedListings(
                    uid,
                    partnerType ? "default" : "standard"
                );


                const cachedCursorValue =
                    cached?.cursor?.sortValue ??
                    cached?.cursor?.createdAt;


                const canReuseCache = Boolean(

                    cached &&

                    !cached.buffer?.length &&

                    (
                        !cached.hasMore ||

                        (
                            cached.cursor?.id &&
                            cachedCursorValue !== undefined
                        )
                    )
                );


                let receivedListings =
                    canReuseCache
                        ? [...cached.listings]
                        : [];


                // Якщо всі оголошення вже є в кеші,
                // запит до Firestore не потрібний

                if (
                    !canReuseCache ||
                    cached.hasMore
                ) {

                    const constraints = [

                        where(
                            "author.uid",
                            "==",
                            uid
                        ),

                        orderBy(
                            "createdAt",
                            "desc"
                        ),

                        orderBy(
                            documentId(),
                            "desc"
                        ),
                    ];


                    // Дозавантажуємо лише ті документи,
                    // яких ще немає в кеші

                    if (
                        canReuseCache &&
                        cached.hasMore
                    ) {

                        constraints.push(
                            startAfter(

                                cachedCursorValue,

                                cached.cursor.id

                            )
                        );
                    }


                    const snapshot =
                        await getDocsFromServer(
                            query(
                                collection(
                                    db,
                                    "listings"
                                ),

                                ...constraints
                            )
                        );


                    if (!isCurrentUser()) {
                        return;
                    }


                    const uniqueListings = new Map(

                        receivedListings.map(
                            (listing) => [
                                listing.id,
                                listing,
                            ]
                        )
                    );


                    snapshot.docs
                        .map(normalizeListing)
                        .forEach((listing) => {

                            uniqueListings.set(
                                listing.id,
                                listing
                            );
                        });


                    receivedListings = [
                        ...uniqueListings.values(),
                    ];
                }


                if (!isCurrentUser()) {
                    return;
                }


                const statistics = {

                    uid,

                    listings: partnerType
                        ? receivedListings
                        : receivedListings.filter(
                            (listing) =>
                                listing.listingKind !== "partner"
                        ),

                    cachedAt:
                        canReuseCache
                            ? cached.cachedAt
                            : Date.now(),

                };


                statisticsCacheRef.current =
                    statistics;


                setStatisticsData(
                    statistics
                );


            } catch (error) {

                if (!isCurrentUser()) {
                    return;
                }

                console.error(
                    "Помилка завантаження статистики:",
                    error
                );

                setStatisticsError(
                    "Не вдалося завантажити дані статистики."
                );
            }
        };


        loadStatistics();


        return () => {

            active = false;
        };

    }, [
        uid,
        showStatistics,
        statisticsVersion,
        partnerType,
        authLoading,
        authError,
    ]);

    const handleDelete = async (listing) => {
        let selectedItem = false;

        const result = await Swal.fire({
            icon: "warning",
            title: "Видалити оголошення?",
            text: `Оголошення «${listing.title || "Без назви"}» буде назавжди видалено.`,

            showCancelButton: true,
            confirmButtonText: "Видалити",
            cancelButtonText: "Скасувати",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            reverseButtons: true,
            focusCancel: true,

            didOpen: (popup) => {
                if (
                    !canCollectBoots ||
                    hasFound("m8k4s2p9v7") ||
                    claimingBootId
                ) {
                    return;
                }

                const element = document.createElement("button");

                element.type = "button";

                element.className =
                    "absolute top-2 right-2 z-10 h-12 w-12 cursor-pointer transition-transform hover:scale-110 active:scale-90 sm:h-14 sm:w-14";

                element.setAttribute(
                    "aria-label",
                    "Забрати чобіток"
                );

                const image = document.createElement("img");

                image.src = "/images/contest-boot.png";
                image.alt = "";
                image.draggable = false;

                image.className =
                    "h-full w-full object-contain drop-shadow-md";

                element.appendChild(image);

                element.addEventListener("click", (event) => {
                    event.preventDefault();
                    event.stopPropagation();

                    selectedItem = true;

                    Swal.close();
                });

                popup.style.position = "relative";
                popup.appendChild(element);
            },
        });

        if (selectedItem) {
            await claimItem("m8k4s2p9v7");
            return;
        }

        if (!result.isConfirmed) {
            return;
        }

        setDeletingId(listing.id);

        try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
                throw new Error(
                    "Необхідна авторизація."
                );
            }

            const idToken =
                await currentUser.getIdToken();

            const response = await fetch(
                "/.netlify/functions/delete-listing",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                        Authorization:
                            `Bearer ${idToken}`,
                    },
                    body: JSON.stringify({
                        listingId: listing.id,
                    }),
                }
            );

            let responseData = null;

            try {
                responseData =
                    await response.json();
            } catch {
                responseData = null;
            }

            if (!response.ok) {
                throw new Error(
                    responseData?.message ||
                    "Не вдалося видалити оголошення."
                );
            }

            // Видаляємо оголошення зі списку
            // та очищаємо кешовані комбінації

            removeListing(
                listing.id,
                currentUser.uid
            );

            if (auth.currentUser?.uid === currentUser.uid) {
                setSelectedListingId((previous) =>
                    previous === listing.id
                        ? null
                        : previous
                );
            }
            // Оновлення кешу статистики

            if (
                auth.currentUser?.uid === currentUser.uid
            ) {

                const cachedStatistics =
                    statisticsCacheRef.current;


                if (
                    cachedStatistics?.uid === currentUser.uid
                ) {

                    const updatedStatistics = {

                        ...cachedStatistics,

                        listings: cachedStatistics.listings.filter(
                            (item) => item.id !== listing.id
                        ),

                    };


                    statisticsCacheRef.current =
                        updatedStatistics;


                    setStatisticsData(
                        updatedStatistics
                    );

                } else {

                    statisticsCacheRef.current = null;

                    setStatisticsData(null);

                    setStatisticsVersion(
                        (previous) => previous + 1
                    );
                }
            }
            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Оголошення видалено",
                showConfirmButton: false,
                timer: 2500,
                timerProgressBar: true,
            });
        } catch (error) {
            console.error(
                "Помилка видалення оголошення:",
                error
            );

            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title:
                    error?.message ||
                    "Не вдалося видалити оголошення",
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true,
            });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="flex min-h-screen flex-col bg-slate-100">
            <Navbar />

            <main className="min-w-0 flex-1">
                <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                    <div className="min-w-0 space-y-6">
                        {/* Заголовок */}
                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <span className="text-sm font-bold uppercase tracking-widest text-blue-600">
                                        Особистий кабінет
                                    </span>

                                    <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                                        Мої оголошення
                                    </h1>

                                    <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
                                        Переглядайте та
                                        керуйте своїми
                                        оголошеннями.
                                    </p>
                                </div>

                                {!loading &&
                                    !loadError && (
                                        <div className="flex w-full flex-col gap-2.5 sm:w-auto">

                                            {/* Кількість оголошень */}

                                            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">

                                                <p className="text-center text-xs text-slate-500">

                                                    {isDefaultQuery

                                                        ? hasMore
                                                            ? "Завантажено"
                                                            : "Оголошень"

                                                        : hasMore
                                                            ? "Завантажено збігів"
                                                            : "Знайдено"
                                                    }

                                                </p>

                                                <div className="mt-1 flex items-center justify-center gap-2">

                                                    <span className="text-xl font-semibold tabular-nums text-[#2861ed]">

                                                        {visibleListings.length}

                                                    </span>

                                                    {canCollectBoots && !hasFound("r2k7m4v9p6") && (

                                                        <button
                                                            type="button"
                                                            disabled={Boolean(claimingBootId)}
                                                            onClick={() => claimItem("r2k7m4v9p6")}
                                                            aria-label="Забрати чобіток"
                                                            className="h-8 w-8 shrink-0 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-9 sm:w-9"
                                                        >

                                                            <img
                                                                src="/images/contest-boot.png"
                                                                alt=""
                                                                draggable={false}
                                                                className="h-full w-full object-contain drop-shadow-md"
                                                            />

                                                        </button>

                                                    )}

                                                </div>

                                            </div>


                                            {/* Панель керування відображенням */}

                                            <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">

                                                <div className="w-full sm:w-auto [&>*]:w-full sm:[&>*]:w-auto [&_button]:flex-1 sm:[&_button]:flex-none [&_button]:justify-center">
                                                    <ListingsViewSwitcher
                                                        value={listingsViewMode}
                                                        onChange={setListingsViewMode}
                                                    />
                                                </div>


                                                {/* Статистика */}

                                                <div className="inline-flex w-full rounded-xl border border-slate-200 bg-white p-1 sm:w-auto">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setShowStatistics(
                                                                (previous) => !previous
                                                            )
                                                        }
                                                        aria-pressed={showStatistics}
                                                        title={
                                                            showStatistics
                                                                ? "Сховати статистику"
                                                                : "Показати статистику"
                                                        }
                                                        className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition sm:w-auto sm:text-sm ${showStatistics
                                                            ? "bg-blue-50 text-[#2861ed]"
                                                            : "text-slate-500 hover:bg-slate-50"
                                                            }`}
                                                    >

                                                        <svg
                                                            className="h-4 w-4 shrink-0"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.8"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <path d="M3 3v18h18" />
                                                            <path d="M7 16v-4" />
                                                            <path d="M12 16V8" />
                                                            <path d="M17 16v-7" />
                                                        </svg>

                                                        Статистика

                                                    </button>

                                                </div>

                                            </div>

                                        </div>
                                    )}
                            </div>
                        </section>
                        {showStatistics && (

                            statisticsError ? (

                                <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">

                                    <p className="text-sm text-red-600">
                                        {statisticsError}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setStatisticsVersion(
                                                (previous) => previous + 1
                                            )
                                        }
                                        className="mt-3 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200"
                                    >
                                        Повторити
                                    </button>

                                </section>

                            ) : statisticsData?.uid === uid &&
                                statisticsData ? (

                                <UserListingsStatistics

                                    listings={statisticsData.listings}

                                    onClose={() =>
                                        setShowStatistics(false)
                                    }

                                />

                            ) : (

                                <section className="rounded-2xl border border-slate-200 bg-white p-6">

                                    <div className="flex items-center justify-center gap-2 text-sm text-slate-500">

                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#2861ed]" />

                                        Завантаження статистики...

                                    </div>

                                </section>

                            )

                        )}
                        {canCollectBoots && !hasFound("c9m4r7v2k8") && (
                            <section className="overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 p-5 shadow-sm sm:p-8">

                                <div className="text-center">
                                    <h2 className="text-xl font-black text-slate-950 sm:text-3xl">
                                        Знайди справжній чобіток!
                                    </h2>

                                    <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
                                        Серед цих чобітків лише один справжній.
                                        Спробуй його відшукати!
                                    </p>
                                </div>

                                <div className="mx-auto mt-6 grid max-w-3xl grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-5">
                                    {colorItems.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            disabled={Boolean(claimingBootId)}
                                            onClick={() => handleColorItem(item)}
                                            aria-label="Перевірити чобіток"
                                            className="flex aspect-square min-w-0 cursor-pointer touch-manipulation items-center justify-center rounded-2xl border border-white bg-white/70 p-2 shadow-sm transition-all duration-300 hover:scale-105 hover:border-blue-200 hover:bg-white active:scale-90 disabled:opacity-50 sm:p-4"
                                        >
                                            <img
                                                src="/images/contest-boot.png"
                                                alt=""
                                                draggable={false}
                                                style={{
                                                    filter: `hue-rotate(${item.hue}deg)`,
                                                }}
                                                className="pointer-events-none h-full w-full select-none object-contain drop-shadow-md"
                                            />
                                        </button>
                                    ))}
                                </div>

                                <div className="mt-5 text-center">
                                    <span className="inline-flex rounded-full bg-white px-4 py-2 text-xs font-bold text-blue-600 shadow-sm sm:text-sm">
                                        Залишилося чобітків: {colorItems.length}
                                    </span>
                                </div>

                            </section>
                        )}
                        {/* Пошук і фільтри */}
                        {/* Пошук і фільтри */}

                        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

                            <UserFilterBar

                                search={search}
                                onSearchChange={setSearch}

                                searchPlaceholder="Пошук серед моїх оголошень..."

                                primaryFilter={{
                                    id: "status",
                                    label: "Статус",
                                    value: statusFilter,
                                    defaultValue: "all",
                                    onChange: setStatusFilter,
                                    options: STATUS_OPTIONS,
                                }}

                                filters={[
                                    {
                                        id: "type",
                                        label: "Тип оголошення",
                                        value: typeFilter,
                                        defaultValue: "Усі типи",
                                        onChange: setTypeFilter,

                                        options: LISTING_TYPES.map((type) => ({
                                            value: type,
                                            label: type,
                                        })),
                                    },
                                ]}

                                sort={{
                                    id: "sort",
                                    label: "Сортування",
                                    value: sortOrder,
                                    defaultValue: "newest",
                                    onChange: setSortOrder,

                                    options: [
                                        {
                                            value: "newest",
                                            label: "Спочатку нові",
                                        },
                                        {
                                            value: "oldest",
                                            label: "Спочатку старі",
                                        },
                                        {
                                            value: "alphabetical",
                                            label: "За назвою",
                                        },
                                        {
                                            value: "views-desc",
                                            label: "Найбільше переглядів",
                                        },
                                        {
                                            value: "views-asc",
                                            label: "Найменше переглядів",
                                        },
                                    ],
                                }}

                                partnerType={partnerType}

                                listings={visibleListings}
                                productCategories={productCategories}
                                partnerFilterValues={partnerFilterValues}

                                onPartnerFilterChange={handlePartnerFilterChange}

                                onReset={resetFilters}

                            />
                            {hasShortSearch ? (

                                <p className="mt-2 text-xs text-slate-400">

                                    Для пошуку введіть хоча б одне слово
                                    з трьох або більше символів.

                                </p>

                            ) : isSearchPending ? (

                                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">

                                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-[#2861ed]" />

                                    Підготовка пошуку...

                                </div>

                            ) : null}
                        </section>

                        {/* Завантаження */}
                        {loading && (
                            <section className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

                                <p className="mt-4 text-sm font-semibold text-slate-500">
                                    Завантаження
                                    оголошень...
                                </p>
                            </section>
                        )}

                        {/* Помилка */}
                        {!loading &&
                            loadError && (
                                <section className="rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
                                    {!authError && (

                                        <button

                                            type="button"

                                            onClick={reload}

                                            className="mt-3 rounded-lg bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"

                                        >
                                            Повторити
                                        </button>

                                    )}
                                </section>
                            )}


                        {/* Порожній результат */}

                        {!loading &&
                            !loadError &&
                            !loadingMore &&
                            !loadMoreError &&
                            !isSearchPending &&
                            filteredListings.length === 0 && (

                                <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">

                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">

                                        <svg
                                            className="h-7 w-7"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                        >
                                            <path d="M4 6h16" />
                                            <path d="M4 12h16" />
                                            <path d="M4 18h10" />
                                        </svg>

                                    </div>


                                    <h2 className="mt-4 text-base font-semibold text-slate-800">

                                        {hasMore
                                            ? "Поки збігів не знайдено"
                                            : "Оголошень не знайдено"}

                                    </h2>


                                    <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-slate-500">

                                        {hasMore

                                            ? "Можна продовжити пошук серед наступних оголошень."

                                            : isDefaultQuery

                                                ? "Тут з’являться ваші оголошення."

                                                : "Спробуйте змінити параметри пошуку або скинути фільтри."

                                        }

                                    </p>


                                    {!isDefaultQuery && (

                                        <button

                                            type="button"

                                            onClick={resetFilters}

                                            className="mt-4 rounded-lg bg-blue-50 px-4 py-2 text-sm font-medium text-[#2861ed] transition hover:bg-blue-100"

                                        >
                                            Скинути фільтри
                                        </button>

                                    )}

                                </section>
                            )}

                        {/* ================================== */}
                        {/* КОМПАКТНІ КАРТКИ ОГОЛОШЕНЬ */}
                        {/* ================================== */}

                        {listingsViewMode === "cards" &&
                            !loading &&
                            !loadError &&
                            visibleListings.length > 0 && (

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                                    {visibleListings.map((listing) => (

                                        <UserManagedListingCard
                                            key={listing.id}

                                            listing={listing}

                                            deleting={
                                                deletingId === listing.id
                                            }

                                            onDelete={handleDelete}

                                            onOpenDetails={setSelectedListingId}
                                        />

                                    ))}

                                </div>

                            )}


                        {/* ================================== */}
                        {/* ТАБЛИЧНИЙ РЕЖИМ */}
                        {/* ================================== */}

                        {listingsViewMode === "table" &&
                            !loading &&
                            !loadError &&
                            visibleListings.length > 0 && (

                                <UserManagedListingsTable
                                    listings={visibleListings}

                                    deletingId={deletingId}

                                    onDelete={handleDelete}

                                    onOpenDetails={setSelectedListingId}
                                />

                            )}


                        {/* ================================== */}
                        {/* ДЕТАЛІ ВИБРАНОГО ОГОЛОШЕННЯ */}
                        {/* ================================== */}

                        {selectedListing &&
                            !loading &&
                            !loadError && (

                                <UserManagedListingDetailsModal
                                    key={selectedListing.id}

                                    listing={selectedListing}

                                    deleting={
                                        deletingId === selectedListing.id
                                    }

                                    onDelete={handleDelete}

                                    onClose={() =>
                                        setSelectedListingId(null)
                                    }
                                />

                            )}

                        {/* Пагінація */}

                        {!loading &&
                            !loadError &&
                            !loadMoreError &&
                            canLoadMore && (

                                <div className="flex flex-col items-center gap-2 py-3">

                                    <button

                                        type="button"

                                        onClick={handleLoadMore}

                                        disabled={
                                            loadingMore ||
                                            isSearchPending
                                        }

                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2861ed] px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"

                                    >

                                        {loadingMore && (

                                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                                        )}


                                        {loadingMore

                                            ? "Завантаження..."

                                            : "Завантажити ще"

                                        }

                                    </button>


                                    <p className="text-xs text-slate-400">

                                        Показано {visibleListings.length}

                                    </p>

                                </div>
                            )}


                        {!loading &&
                            !loadError &&
                            !hasMore &&
                            visibleListings.length > 0 && (

                                <p className="py-3 text-center text-xs text-slate-400">

                                    Показано всі {visibleListings.length} оголошень

                                </p>

                            )}
                        {/* Помилка дозавантаження */}

                        {loadMoreError && (
                            <div className="flex flex-col items-center gap-3 py-4">

                                <p className="text-center text-sm text-red-600">
                                    {loadMoreError}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => retry()}
                                    className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                                >
                                    Повторити
                                </button>

                            </div>
                        )}

                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
};


export default UserListings;