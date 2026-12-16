import {
    useEffect,
    useState,
} from "react";

import {
    arrayRemove,
    arrayUnion,
    doc,
    updateDoc,
} from "firebase/firestore";



import Swal from "sweetalert2";

import { db } from "../../../firebase";
import { useCurrentUser } from "../../../context/CurrentUserContext";
import {
    HOME_FAVORITE_EVENT,
    readHomeFavoriteOverride,
    updateHomeListingFavorite,
} from "../../../utils/cache/homeListingsCache";
const FavoriteButton = ({
    listing,
    variant = "card",
    theme = "dark",
    disabled = false,
}) => {
    const { currentUser, status } = useCurrentUser();

    const [updating, setUpdating] =
        useState(false);
    const [, setFavoriteRevision] = useState(0);



    useEffect(() => {
        const handleFavoriteChange = (event) => {
            const detail = event.detail;

            if (
                detail?.listingId !== listing.id ||
                detail?.uid !== currentUser?.uid
            ) {
                return;
            }

            setFavoriteRevision(
                (previous) => previous + 1
            );
        };

        window.addEventListener(
            HOME_FAVORITE_EVENT,
            handleFavoriteChange
        );

        return () => {
            window.removeEventListener(
                HOME_FAVORITE_EVENT,
                handleFavoriteChange
            );
        };
    }, [listing.id, currentUser?.uid]);
    /*
     * Поки Firebase перевіряє сесію
     * або користувач не авторизований,
     * кнопку не показуємо.
     */
    if (
        status !== "ready" ||
        !currentUser
    ) {
        return null;
    }


    const favoriteUserIds =
        Array.isArray(
            listing.favoriteUserIds
        )
            ? listing.favoriteUserIds
            : [];


    /*
     * Тепер використовуємо
     * Firebase Authentication UID.
     */
    const favoriteFromListing =
        favoriteUserIds.includes(
            currentUser.uid
        );

    const localFavorite = readHomeFavoriteOverride(
        listing.id,
        currentUser.uid
    );

    const isFavorite =
        localFavorite !== null
            ? localFavorite
            : favoriteFromListing;


    const handleFavorite =
        async (event) => {
            /*
             * Картка оголошення
             * сама є клікабельною.
             *
             * Тому не дозволяємо
             * кліку по сердечку
             * відкривати оголошення.
             */
            event.preventDefault();
            event.stopPropagation();

            if (updating || disabled) {
                return;
            }

            setUpdating(true);

            try {
                const listingRef =
                    doc(
                        db,
                        "listings",
                        listing.id
                    );


                /*
                 * ВИДАЛЕННЯ З ОБРАНОГО
                 */
                if (isFavorite) {
                    await updateDoc(
                        listingRef,
                        {
                            favoriteUserIds:
                                arrayRemove(
                                    currentUser.uid
                                ),
                        }
                    );
                    updateHomeListingFavorite(
                        listing.id,
                        currentUser.uid,
                        false
                    );
                    await Swal.fire({
                        toast: true,
                        position:
                            "top-end",
                        icon: "success",
                        title:
                            "Видалено з обраного",
                        showConfirmButton:
                            false,
                        timer: 1800,
                        timerProgressBar:
                            true,
                        background: "rgb(var(--color-elevated))",
                        color: "rgb(var(--color-primary))",
                    });

                    return;
                }


                /*
                 * ДОДАВАННЯ В ОБРАНЕ
                 */
                await updateDoc(
                    listingRef,
                    {
                        favoriteUserIds:
                            arrayUnion(
                                currentUser.uid
                            ),
                    }
                );
                updateHomeListingFavorite(
                    listing.id,
                    currentUser.uid,
                    true
                );
                await Swal.fire({
                    toast: true,
                    position:
                        "top-end",
                    icon: "success",
                    title:
                        "Додано в обране",
                    showConfirmButton:
                        false,
                    timer: 1800,
                    timerProgressBar:
                        true,
                    background: "rgb(var(--color-elevated))",
                    color: "rgb(var(--color-primary))",
                });
            } catch (error) {
                console.error(
                    "Помилка зміни обраного:",
                    error
                );

                await Swal.fire({
                    toast: true,
                    position:
                        "top-end",
                    icon: "error",
                    title:
                        "Не вдалося змінити обране",
                    showConfirmButton:
                        false,
                    timer: 2200,
                    timerProgressBar:
                        true,
                    background: "rgb(var(--color-elevated))",
                    color: "rgb(var(--color-primary))",
                });
            } finally {
                setUpdating(false);
            }
        };


    return (
        <button
            type="button"
            onClick={
                handleFavorite
            }
            disabled={updating || disabled}
            aria-pressed={isFavorite}
            className={`
    flex h-11 w-11 shrink-0
    items-center justify-center
    text-[#f35179]
    transition-all duration-200

    ${variant === "reels"
                    ? `rounded-full border backdrop-blur-md
            ${theme === "dark"
                        ? "border-white/10 bg-black/30"
                        : "border-slate-300/60 bg-white/80"
                    }`
                    : "absolute bottom-2 right-1 z-20"
                }

    ${updating
                    ? "cursor-wait opacity-50"
                    : disabled
                        ? "cursor-not-allowed opacity-50"
                        : "hover:scale-110 active:scale-95"
                }
`}
            title={
                isFavorite
                    ? "Видалити з обраного"
                    : "Додати в обране"
            }
            aria-label={
                isFavorite
                    ? "Видалити з обраного"
                    : "Додати в обране"
            }
        >
            {updating ? (
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-[#f35179] border-t-transparent" />
            ) : (
                <HeartIcon
                    filled={
                        isFavorite
                    }
                />
            )}
        </button>
    );
};


const HeartIcon = ({
    filled = false,
}) => {
    return (
        <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill={
                filled
                    ? "currentColor"
                    : "none"
            }
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
        </svg>
    );
};


export default FavoriteButton;