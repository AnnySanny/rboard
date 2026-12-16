import { useEffect, useRef, useState } from "react";
import {
    X,
    Search,
    MessageCircle,
    ClipboardList,
    CircleCheck,
    Circle,
} from "lucide-react";

export default function SelectListingModal({
    listings = [],
    onClose,
    onConfirm,
}) {
    const dialogRef = useRef(null);

    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        const previousOverflow =
            document.body.style.overflow;

        dialog.showModal();

        document.body.style.overflow = "hidden";

        return () => {
            dialog.close();

            document.body.style.overflow =
                previousOverflow;
        };
    }, []);

    const filteredListings = listings.filter((listing) =>
        listing.title
            .toLocaleLowerCase("uk-UA")
            .includes(
                search.trim().toLocaleLowerCase("uk-UA")
            )
    );

    const handleConfirm = () => {
        if (!selectedId) return;

        const message = onConfirm(selectedId);

        if (message) {
            setError(message);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
            aria-labelledby="select-listing-title"
            className="fixed inset-0 m-auto max-h-[85vh] w-11/12 max-w-lg overflow-hidden rounded-3xl border border-border bg-surface p-0 text-left shadow-elevated outline-none backdrop:bg-overlay/60 backdrop:backdrop-blur-sm"
        >
            <div
                className="flex max-h-[85vh] flex-col"
                style={{ maxHeight: "85dvh" }}
            >

                <div className="flex shrink-0 items-start gap-3 border-b border-border p-4 sm:p-6">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                        <MessageCircle size={24} />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2
                            id="select-listing-title"
                            className="text-lg font-black text-primary sm:text-xl"
                        >
                            Написати автору
                        </h2>

                        <p className="mt-1 text-xs leading-5 text-tertiary sm:text-sm">
                            Оберіть оголошення, щодо якого
                            бажаєте розпочати розмову.
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрити вікно"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-tertiary transition hover:bg-danger-soft hover:text-danger"
                    >
                        <X size={19} />
                    </button>

                </div>

                <div className="shrink-0 px-4 pb-3 pt-4 sm:px-6">

                    <div className="relative">

                        <Search
                            size={18}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setSelectedId(null);
                                setError("");
                            }}
                            placeholder="Пошук оголошень..."
                            aria-label="Пошук оголошень"
                            autoComplete="off"
                            className="h-12 w-full rounded-xl border border-border bg-muted pl-10 pr-10 text-base text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:bg-input focus:ring-4 focus:ring-accent/20 sm:text-sm"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setSelectedId(null);
                                    setError("");
                                }}
                                aria-label="Очистити пошук"
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-tertiary transition hover:bg-hover hover:text-secondary"
                            >
                                <X size={17} />
                            </button>
                        )}

                    </div>

                    <p className="mt-3 text-xs font-semibold text-tertiary">
                        Знайдено оголошень: {filteredListings.length}
                    </p>

                </div>

                <div className="min-h-0 max-h-[320px] flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">

                    {filteredListings.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-border bg-muted px-4 py-8 text-center">

                            <Search
                                size={30}
                                className="mx-auto text-tertiary/50"
                            />

                            <h3 className="mt-3 text-sm font-bold text-secondary">
                                {listings.length === 0
                                    ? "Немає активних оголошень"
                                    : "Оголошень не знайдено"}
                            </h3>

                            <p className="mt-1 text-xs text-tertiary">
                                {listings.length === 0
                                    ? "Користувач наразі не має активних оголошень."
                                    : "Спробуйте змінити пошуковий запит."}
                            </p>

                        </div>
                    ) : (
                        filteredListings.map((listing) => {
                            const isSelected =
                                selectedId === listing.id;

                            return (
                                <button
                                    key={listing.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        setSelectedId(listing.id);
                                        setError("");
                                    }}
                                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition duration-200 ${isSelected
                                        ? "border-accent bg-accent-soft ring-2 ring-accent/15"
                                        : "border-border bg-surface hover:border-accent-border hover:bg-muted"
                                        }`}
                                >

                                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isSelected
                                        ? "bg-brand text-on-brand"
                                        : "bg-accent-soft text-accent"
                                        }`}>
                                        <ClipboardList size={21} />
                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <p className="break-words text-sm font-bold leading-5 text-primary">
                                            {listing.title}
                                        </p>
                                    </div>

                                    {isSelected ? (
                                        <CircleCheck
                                            size={21}
                                            className="shrink-0 text-accent"
                                        />
                                    ) : (
                                        <Circle
                                            size={21}
                                            className="shrink-0 text-tertiary/50"
                                        />
                                    )}

                                </button>
                            );
                        })
                    )}

                </div>

                <div className="shrink-0 border-t border-border bg-surface p-4 sm:p-6">

                    {error && (
                        <p
                            role="alert"
                            className="mb-3 text-sm font-medium text-danger"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex gap-2 sm:gap-3">

                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-border px-3 py-3 text-sm font-semibold text-secondary transition hover:bg-hover active:scale-95"
                        >
                            Скасувати
                        </button>

                        <button
                            type="button"
                            disabled={!selectedId}
                            onClick={handleConfirm}
                            className="flex flex-[1.5] items-center justify-center gap-2 rounded-xl bg-brand px-3 py-3 text-sm font-bold text-on-brand shadow-card transition hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <MessageCircle
                                size={17}
                                className="shrink-0"
                            />
                            Перейти до чату
                        </button>

                    </div>

                </div>

            </div>
        </dialog>
    );
}