import {
    useEffect,
    useState,
} from "react";
import {
    useNavigate,
    useParams,
    useLocation,
} from "react-router-dom";

import ListingDetailsSkeleton from "../../components/listings/details/ListingDetailsSkeleton";
import useListingSEO from "../../hooks/useListingSEO";
import ScrollToTopButton from "../../components/ui/ScrollToTopButton";
import useListingDetails from "../../hooks/useListingDetails";
import ListingsSkeleton from "../../components/listings/cards/ListingsSkeleton";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import SearchFilters from "../../components/ui/SearchFilters";
import ListingsSection from "../../components/listings/cards/ListingsSection";
import AddListingButton from "../../components/listings/forms/AddListingButton";
import ListingDetailsModal from "../../components/listings/details/ListingDetailsModal";
import ListingReels from "../../components/listings/reels/ListingReels";
import PartnerCreateListingButton from "../../components/partners/PartnerCreateListingButton";
import RealEstateDetailsModal from "../../components/partners/realEstate/details/RealEstateDetailsModal";
import ProductDetailsModal from "../../components/partners/retail/details/ProductDetailsModal";
import useHomeListings from "../../hooks/useHomeListings";



import { useCurrentUser } from "../../context/CurrentUserContext";

const categoryRoutes = {
    sale: "Продаж",
    buy: "Купівля",
    rent: "Оренда",
    services: "Послуга",
    jobs: "Робота",
    questions: "Питання",
    exchange: "Обмін",
    free: "Віддам безкоштовно",
    "lost-found": "Загублено / знайдено",
    events: "Подія",
    community: "Оголошення громади",
    other: "Інше",
};

const categorySlugs = Object.fromEntries(
    Object.entries(categoryRoutes).map(
        ([slug, category]) => [
            category,
            slug,
        ]
    )
);
const isListingActive = (expiresAt) => {
    if (!expiresAt) return false;

    const expirationTime =
        expiresAt?.toMillis?.() ??
        new Date(expiresAt).getTime();

    return expirationTime > Date.now();
};
const Home = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const mobileNavAction = location.state?.mobileNavAction;


    const {
        listingId,
        categorySlug,
    } = useParams();
    const [feedEnabled, setFeedEnabled] = useState(
        () => !listingId
    );

    useEffect(() => {
        if (!listingId) {
            setFeedEnabled(true);
        }
    }, [listingId]);
    const {
        currentUser: verifiedUser,
        profile,
        status,
    } = useCurrentUser();

    const favoritesRoleLoading = status === "loading";

    const canSeeFavorites =
        status === "ready" &&
        profile?.role === "user";

    const currentUser =
        canSeeFavorites ? verifiedUser : null;

    const partnerType =
        canSeeFavorites &&
            profile?.partner === true &&
            ["real_estate", "retail"].includes(profile.partnerType)
            ? profile.partnerType
            : "";

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setDebouncedSearch(
                search.trim()
            );
        }, 800);

        return () => {
            clearTimeout(timeoutId);
        };
    }, [search]);
    const [isReelsOpen, setIsReelsOpen] = useState(false);

    const [activeCategory, setActiveCategory] =
        useState(
            () => categoryRoutes[categorySlug] || "Усі"
        );


    useEffect(() => {
        if (!categorySlug) {
            return;
        }

        const category =
            categoryRoutes[categorySlug];

        if (category) {
            setActiveCategory(category);
        }
    }, [categorySlug]);


    const handleCategoryChange = (category) => {
        setActiveCategory(category);

        if (category === "Усі") {
            navigate("/");
            return;
        }
        if (category === "Обрані") {
            navigate("/");
            return;
        }

        const slug =
            categorySlugs[category];

        if (slug) {
            navigate(`/category/${slug}`);
        }
    };

    const [sortOrder, setSortOrder] =
        useState("default");

    const [viewMode, setViewMode] =
        useState("grid");

    const {
        listings,
        loading,
        loadingMore,
        loadError,
        hasMoreListings,
        loadMoreListings,
    } = useHomeListings({
        feedEnabled,
        activeCategory,
        sortOrder,
        currentUser,
        debouncedSearch,
        isListingActive,
    });

    useEffect(() => {
        if (!mobileNavAction || !feedEnabled) return;

        if (mobileNavAction === "reels" && loading) {
            return;
        }

        if (mobileNavAction === "home") {
            setActiveCategory("Усі");

            window.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }

        if (mobileNavAction === "search") {
            document
                .getElementById("home-search")
                ?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
        }

        if (mobileNavAction === "reels") {
            const hasReels = listings.some(
                (item) => item.listingKind !== "partner"
            );

            if (!loadError && hasReels) {
                setIsReelsOpen(true);
            }
        }

        navigate(location.pathname + location.search, {
            replace: true,
            state: null,
        });

    }, [
        mobileNavAction,
        feedEnabled,
        loading,
        loadError,
        listings,
        location.pathname,
        location.search,
        navigate,
    ]);
    const {
        selectedListing,
        directListingState,
        setDirectListing,
    } = useListingDetails({
        listingId,
        listings,
        isListingActive,
    });


    useListingSEO({
        selectedListing,
        categorySlug,
        listingId,
        directListingState,
    });



    const openListing = (listing) => {
        navigate(`/listing/${listing.id}`, {
            state: {
                fromHome: true,
            },
        });
    };
    const openRelatedListing = (listing) => {
        if (!listing?.id) return;


        setDirectListing(listing);

        navigate(`/listing/${listing.id}`, {
            state: {
                fromHome: true,
            },
        });
    };
    const closeListing = () => {
        const slug = categorySlugs[activeCategory];

        navigate(
            slug ? `/category/${slug}` : "/"
        );
    };

    return (
        <div className="flex min-h-screen flex-col bg-page">
            <Navbar />

            <main className="flex-1">

                {listingId && !selectedListing && (
                    <div className="mx-auto max-w-6xl px-4 py-20 text-center">

                        {directListingState.id === listingId &&
                            ["unavailable", "error"].includes(
                                directListingState.status
                            ) ? (
                            <div className="space-y-4">
                                <h2 className="text-xl font-semibold text-primary">
                                    {directListingState.status === "unavailable"
                                        ? "Оголошення недоступне"
                                        : "Не вдалося завантажити оголошення"}
                                </h2>

                                <p className="text-sm text-secondary">
                                    {directListingState.status === "unavailable"
                                        ? "Можливо, оголошення видалено або термін його дії завершився."
                                        : "Спробуйте оновити сторінку пізніше."}
                                </p>

                                <button
                                    type="button"
                                    onClick={closeListing}
                                    className="rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-on-brand"
                                >
                                    Перейти до оголошень
                                </button>
                            </div>
                        ) : (
                            <ListingDetailsSkeleton />
                        )}

                    </div>
                )}

                {feedEnabled && (
                    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
                        <h1 className="sr-only">
                            Оголошення Рахів — локальна дошка оголошень RBoard
                        </h1>
                        <div
                            className={`grid gap-3 ${partnerType ? "sm:grid-cols-2" : "grid-cols-1"
                                }`}
                        >
                            <div className="min-w-0">
                                <AddListingButton />
                            </div>

                            {partnerType && (
                                <div className="min-w-0">
                                    <PartnerCreateListingButton
                                        partnerType={partnerType}
                                        onCreate={(type) => {
                                            if (type === "real_estate") {
                                                navigate("/user/partner/create/real-estate");
                                            } else if (type === "retail") {
                                                navigate("/user/partner/create/retail");
                                            }
                                        }}
                                    />
                                </div>
                            )}
                        </div>

                        <SearchFilters
                            search={search}
                            setSearch={setSearch}
                            activeCategory={activeCategory}
                            setActiveCategory={handleCategoryChange}
                            sortOrder={sortOrder}
                            setSortOrder={setSortOrder}
                            viewMode={viewMode}
                            setViewMode={setViewMode}
                            canSeeFavorites={canSeeFavorites}
                            favoritesRoleLoading={favoritesRoleLoading}
                            onOpenReels={() => {
                                if (!loading && !loadError && listings.length > 0) {
                                    setIsReelsOpen(true);
                                }
                            }}
                        />

                        {loading && (
                            <ListingsSkeleton
                                viewMode={viewMode}
                                count={6}
                            />
                        )}

                        {loadError && (
                            <div className="my-8 rounded-2xl border border-danger-border bg-danger-soft p-4 text-center text-sm font-medium text-danger">
                                {loadError}
                            </div>
                        )}

                        {!loading && !loadError && (
                            <>
                                <ListingsSection
                                    listings={listings}
                                    viewMode={viewMode}
                                    onListingClick={openListing}
                                    canSeeFavorites={canSeeFavorites}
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
                )}
            </main>

            {selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "real_estate" ? (

                <RealEstateDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                />

            ) : selectedListing?.listingKind === "partner" &&
                selectedListing?.partnerType === "retail" ? (

                <ProductDetailsModal
                    listing={selectedListing}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                />

            ) : (

                <ListingDetailsModal
                    listing={selectedListing}
                    relatedCandidates={listings}
                    onClose={closeListing}
                    onSelectRelated={openRelatedListing}
                />

            )}
            {isReelsOpen && (
                <ListingReels
                    listings={listings.filter(
                        (item) => item.listingKind !== "partner"
                    )}
                    onClose={() => setIsReelsOpen(false)}
                    onLoadMore={loadMoreListings}
                    hasMoreListings={hasMoreListings}
                    loadingMore={loadingMore}
                    canSeeFavorites={canSeeFavorites}
                />
            )}
            <Footer />
            <ScrollToTopButton />
        </div>
    );
};

export default Home;