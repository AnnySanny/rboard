import { Share2, X } from "lucide-react";
import Swal from "sweetalert2";

const ListingModalActions = ({
    listing,
    onClose,
}) => {
    const handleShare = async () => {
        if (!listing?.id) return;

        const url = new URL(
            `/listing/${encodeURIComponent(listing.id)}`,
            window.location.origin
        ).href;

        const isMobile = window.matchMedia(
            "(pointer: coarse)"
        ).matches;

        const shareData = {
            title: listing.title || "Оголошення RBoard",
            url,
        };

        // Системне меню поширення на телефонах
        if (isMobile && typeof navigator.share === "function") {
            try {
                await navigator.share(shareData);
                return;
            } catch (error) {
                if (error.name === "AbortError") return;
            }
        }

        // Копіювання посилання
        try {
            await navigator.clipboard.writeText(url);

            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Посилання скопійовано",
                showConfirmButton: false,
                timer: 1600,
                timerProgressBar: true,
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });
        } catch {
            // Якщо браузер не дозволив копіювання
            Swal.fire({
                title: "Посилання на оголошення",
                input: "text",
                inputValue: url,
                inputAttributes: {
                    readonly: "readonly",
                },
                confirmButtonText: "Закрити",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
                didOpen: () => {
                    Swal.getInput()?.select();
                },
            });
        }
    };

    const buttonClass =
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface/90 shadow-card backdrop-blur transition sm:h-10 sm:w-10";

    return (
        <div className="absolute right-3 top-3 z-20 flex items-center gap-2 sm:right-4 sm:top-4">

            <button
                type="button"
                onClick={handleShare}
                title="Поділитися оголошенням"
                aria-label="Поділитися оголошенням"
                className={`${buttonClass} text-tertiary hover:bg-accent-soft hover:text-accent`}
            >
                <Share2 size={16} />
            </button>

            <button
                type="button"
                onClick={onClose}
                aria-label="Закрити вікно"
                title="Закрити"
                className={`${buttonClass} text-tertiary hover:bg-danger-soft hover:text-danger`}
            >
                <X size={19} />
            </button>

        </div>
    );
};

export default ListingModalActions;