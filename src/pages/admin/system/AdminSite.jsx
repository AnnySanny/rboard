import {
    useEffect,
    useState,
} from "react";
import RealEstateDetailsModal from "../../../components/partners/realEstate/details/RealEstateDetailsModal";
import { mapListingDocument } from "../../../utils/listings/listingMapper";
import ProductDetailsModal from "../../../components/partners/retail/details/ProductDetailsModal";
import {
    collection,
    getDocs,
    limit,
    orderBy,
    query,
    startAfter,
    where,
    Timestamp,
} from "firebase/firestore";

import {
    useNavigate,
} from "react-router-dom";

import {
    db,
} from "../../../firebase";

import SearchFilters from "../../../components/ui/SearchFilters";
import ListingsSection from "../../../components/listings/cards/ListingsSection";
import ListingDetailsModal from "../../../components/listings/details/ListingDetailsModal";


const LISTINGS_PER_PAGE = 24;


const searchPhrases = [
    "Шукаю козу...",
    "Загубив телефон...",
    "Шукаю транспорт...",
    "Потрібен майстер...",
    "Шукаю квартиру...",
    "Продам велосипед...",
    "Шукаю роботу...",
    "Віддам кошенят...",
];


const isListingActive = (expiresAt) => {
    if (!expiresAt) {
        return false;
    }

    const expirationDate =
        expiresAt?.toDate?.() ||
        (
            expiresAt instanceof Date
                ? expiresAt
                : new Date(expiresAt)
        );

    if (
        Number.isNaN(
            expirationDate.getTime()
        )
    ) {
        return false;
    }

    return (
        expirationDate.getTime() >
        Date.now()
    );
};


const AdminSite = () => {
    const navigate = useNavigate();

    const [search, setSearch] =
        useState("");
    const [
        debouncedSearch,
        setDebouncedSearch,
    ] = useState("");

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setDebouncedSearch(
                search.trim()
            );
        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [search]);

    const [
        searchPlaceholder,
        setSearchPlaceholder,
    ] = useState("");

    const [
        activeCategory,
        setActiveCategory,
    ] = useState("Усі");

    const [
        sortOrder,
        setSortOrder,
    ] = useState("newest");

    const [
        viewMode,
        setViewMode,
    ] = useState("grid");

    const [
        listings,
        setListings,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        loadError,
        setLoadError,
    ] = useState("");

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    const [
        lastDocument,
        setLastDocument,
    ] = useState(null);

    const [
        hasMoreListings,
        setHasMoreListings,
    ] = useState(true);

    const [
        selectedListing,
        setSelectedListing,
    ] = useState(null);


    /* ========================= */
    /* АНІМАЦІЯ PLACEHOLDER */
    /* ========================= */

    useEffect(() => {
        let phraseIndex = 0;
        let charIndex = 0;
        let timeoutId;

        const typePhrase = () => {
            const currentPhrase =
                searchPhrases[
                phraseIndex
                ];

            if (
                charIndex <
                currentPhrase.length
            ) {
                charIndex++;

                setSearchPlaceholder(
                    currentPhrase.slice(
                        0,
                        charIndex
                    )
                );

                timeoutId =
                    setTimeout(
                        typePhrase,
                        100
                    );

                return;
            }

            timeoutId =
                setTimeout(() => {
                    setSearchPlaceholder(
                        ""
                    );

                    phraseIndex =
                        (
                            phraseIndex +
                            1
                        ) %
                        searchPhrases.length;

                    charIndex = 0;

                    timeoutId =
                        setTimeout(
                            typePhrase,
                            300
                        );
                }, 2000);
        };

        typePhrase();

        return () => {
            clearTimeout(
                timeoutId
            );
        };
    }, []);
   
    const getSortConfig = () => {
        switch (sortOrder) {
            case "oldest":
                return {
                    field: "createdAt",
                    direction: "asc",
                };

            case "alphabetical-asc":
                return {
                    field: "title",
                    direction: "asc",
                };

            case "alphabetical-desc":
                return {
                    field: "title",
                    direction: "desc",
                };

            case "views-desc":
                return {
                    field: "views",
                    direction: "desc",
                };

            case "views-asc":
                return {
                    field: "views",
                    direction: "asc",
                };

            case "newest":
            default:
                return {
                    field: "createdAt",
                    direction: "desc",
                };
        }
    };

    const buildListingsQuery = (
        lastVisibleDocument = null
    ) => {
        const constraints = [
            where(
                "status",
                "==",
                "approved"
            ),
            where(
                "expiresAt",
                ">",
                Timestamp.now()
            ),
        ];

        if (
            activeCategory !== "Усі" &&
            activeCategory !== "Обрані"
        ) {
            constraints.push(
                where(
                    "type",
                    "==",
                    activeCategory
                )
            );
        }

        const sortConfig =
            getSortConfig();

        constraints.push(
            orderBy(
                sortConfig.field,
                sortConfig.direction
            )
        );

        if (lastVisibleDocument) {
            constraints.push(
                startAfter(
                    lastVisibleDocument
                )
            );
        }

        constraints.push(
            limit(LISTINGS_PER_PAGE)
        );

        return query(
            collection(db, "listings"),
            ...constraints
        );
    };

    const buildSearchQuery = (
        lastVisibleDocument = null
    ) => {
        const searchValue =
            debouncedSearch.trim();

        const constraints = [
            where(
                "status",
                "==",
                "approved"
            ),
            where(
                "title",
                ">=",
                searchValue
            ),
            where(
                "title",
                "<=",
                searchValue + "\uf8ff"
            ),
            orderBy(
                "title",
                "asc"
            ),
        ];

        if (
            activeCategory !== "Усі" &&
            activeCategory !== "Обрані"
        ) {
            constraints.push(
                where(
                    "type",
                    "==",
                    activeCategory
                )
            );
        }

        if (lastVisibleDocument) {
            constraints.push(
                startAfter(
                    lastVisibleDocument
                )
            );
        }

        constraints.push(
            limit(LISTINGS_PER_PAGE)
        );

        return query(
            collection(db, "listings"),
            ...constraints
        );
    };

    const loadListings = async () => {
        setLoading(true);
        setLoadError("");

        try {
            const listingsQuery =
                debouncedSearch
                    ? buildSearchQuery()
                    : buildListingsQuery();

            const snapshot =
                await getDocs(
                    listingsQuery
                );

            const receivedListings =
                snapshot.docs
                    .filter((document) => {
                        const data =
                            document.data();

                        return isListingActive(
                            data.expiresAt
                        );
                    })
                    .map(
                        mapListingDocument
                    );

            setListings(
                receivedListings
            );

            const lastDoc =
                snapshot.docs[
                snapshot.docs.length - 1
                ] || null;

            setLastDocument(
                lastDoc
            );

            setHasMoreListings(
                snapshot.docs.length ===
                LISTINGS_PER_PAGE
            );
        } catch (error) {
            console.error(
                "Помилка завантаження оголошень:",
                error
            );

            setListings([]);

            setLoadError(
                "Не вдалося завантажити оголошення."
            );
        } finally {
            setLoading(false);
        }
    };

    const loadMoreListings = async () => {
        if (
            !lastDocument ||
            loadingMore
        ) {
            return;
        }

        setLoadingMore(true);
        setLoadError("");

        try {
            const listingsQuery =
                debouncedSearch
                    ? buildSearchQuery(
                        lastDocument
                    )
                    : buildListingsQuery(
                        lastDocument
                    );

            const snapshot =
                await getDocs(
                    listingsQuery
                );

            const receivedListings =
                snapshot.docs
                    .filter((document) => {
                        const data =
                            document.data();

                        return isListingActive(
                            data.expiresAt
                        );
                    })
                    .map(
                        mapListingDocument
                    );

            setListings(
                (currentListings) => [
                    ...currentListings,
                    ...receivedListings,
                ]
            );

            const lastDoc =
                snapshot.docs[
                snapshot.docs.length - 1
                ] || null;

            setLastDocument(
                lastDoc
            );

            setHasMoreListings(
                snapshot.docs.length ===
                LISTINGS_PER_PAGE
            );
        } catch (error) {
            console.error(
                "Помилка завантаження наступних оголошень:",
                error
            );

            setLoadError(
                "Не вдалося завантажити наступні оголошення."
            );
        } finally {
            setLoadingMore(false);
        }
    };

    useEffect(() => {
        loadListings();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        activeCategory,
        sortOrder,
        debouncedSearch,
    ]);
    /* ========================= */
    /* ВІДКРИТТЯ ОГОЛОШЕННЯ */
    /* ========================= */

    const openListing = (
        listing
    ) => {
        setSelectedListing(
            listing
        );
    };


    const closeListing = () => {
        setSelectedListing(
            null
        );
    };


    /* ========================= */
    /* СТВОРЕННЯ ОГОЛОШЕННЯ */
    /* ========================= */

    const handleCreateListing =
        () => {
            navigate(
                "/dashboard/admin-create-listing"
            );
        };


    return (
        <>
            <div className="min-w-0">

                {/* ========================= */}
                {/* ВЕРХНІЙ БЛОК */}
                {/* ========================= */}

                <div className="mb-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-black tracking-tight text-primary sm:text-3xl">
                                Головна сайту
                            </h1>

                            <p className="mt-1 text-sm text-tertiary">
                                Перегляд активних оголошень так, як вони відображаються на сайті.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={
                                handleCreateListing
                            }
                            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover"
                        >
                            <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M12 5v14" />
                                <path d="M5 12h14" />
                            </svg>

                            Додати оголошення
                        </button>
                    </div>
                </div>


                {/* ========================= */}
                {/* ФІЛЬТРИ */}
                {/* ========================= */}

                <SearchFilters
                    search={search}
                    setSearch={setSearch}
                    searchPlaceholder={
                        searchPlaceholder
                    }
                    activeCategory={
                        activeCategory
                    }
                    setActiveCategory={
                        setActiveCategory
                    }
                    sortOrder={
                        sortOrder
                    }
                    setSortOrder={
                        setSortOrder
                    }
                    viewMode={
                        viewMode
                    }
                    setViewMode={
                        setViewMode
                    }
                />



                {loading && (
                    <div className="py-16 text-center text-tertiary">
                        Завантаження оголошень...
                    </div>
                )}


                {loadError && (
                    <div className="my-8 rounded-2xl border border-danger-border bg-danger-soft p-4 text-center text-sm font-medium text-danger">
                        {loadError}
                    </div>
                )}



                {!loading &&
                    !loadError && (
                        <>
                            <ListingsSection
                                listings={listings}
                                viewMode={viewMode}
                                onListingClick={openListing}
                            />

                            {hasMoreListings && (
                                <div className="mt-10 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={loadMoreListings}
                                        disabled={loadingMore}
                                        className="rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-on-brand shadow-card transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {loadingMore
                                            ? "Завантаження..."
                                            : "Завантажити ще"}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
            </div>


            {/* ========================= */}
            {/* ДЕТАЛІ ОГОЛОШЕННЯ */}
            {/* ========================= */}

            {selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "real_estate" ? (

                <RealEstateDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openListing}
                />

            ) : selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "retail" ? (

                <ProductDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openListing}
                />

            ) : (

                <ListingDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openListing}
                />

            )}
        </>
    );
};


export default AdminSite;