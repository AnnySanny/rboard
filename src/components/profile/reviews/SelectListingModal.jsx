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
            className="fixed inset-0 m-auto max-h-[85vh] w-11/12 max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-left shadow-2xl outline-none backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
        >
            <div
                className="flex max-h-[85vh] flex-col"
                style={{ maxHeight: "85dvh" }}
            >

                <div className="flex shrink-0 items-start gap-3 border-b border-slate-100 p-4 sm:p-6">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                        <MessageCircle size={24} />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2
                            id="select-listing-title"
                            className="text-lg font-black text-slate-950 sm:text-xl"
                        >
                            Написати автору
                        </h2>

                        <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                            Оберіть оголошення, щодо якого
                            бажаєте розпочати розмову.
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрити вікно"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
                    >
                        <X size={19} />
                    </button>

                </div>

                <div className="shrink-0 px-4 pb-3 pt-4 sm:px-6">

                    <div className="relative">

                        <Search
                            size={18}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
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
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 sm:text-sm"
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
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={17} />
                            </button>
                        )}

                    </div>

                    <p className="mt-3 text-xs font-semibold text-slate-400">
                        Знайдено оголошень: {filteredListings.length}
                    </p>

                </div>

                <div className="min-h-0 max-h-[320px] flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">

                    {filteredListings.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">

                            <Search
                                size={30}
                                className="mx-auto text-slate-300"
                            />

                            <h3 className="mt-3 text-sm font-bold text-slate-700">
                                {listings.length === 0
                                    ? "Немає активних оголошень"
                                    : "Оголошень не знайдено"}
                            </h3>

                            <p className="mt-1 text-xs text-slate-400">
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
                                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition duration-200 ${
                                        isSelected
                                            ? "border-blue-400 bg-blue-50 ring-2 ring-blue-100"
                                            : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                                    }`}
                                >

                                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                        isSelected
                                            ? "bg-blue-600 text-white"
                                            : "bg-blue-50 text-blue-600"
                                    }`}>
                                        <ClipboardList size={21} />
                                    </div>

                                    <div className="min-w-0 flex-1">

                                        <p className="break-words text-sm font-bold leading-5 text-slate-800">
                                            {listing.title}
                                        </p>
                                    </div>

                                    {isSelected ? (
                                        <CircleCheck
                                            size={21}
                                            className="shrink-0 text-blue-600"
                                        />
                                    ) : (
                                        <Circle
                                            size={21}
                                            className="shrink-0 text-slate-300"
                                        />
                                    )}

                                </button>
                            );
                        })
                    )}

                </div>

                <div className="shrink-0 border-t border-slate-100 bg-white p-4 sm:p-6">

                    {error && (
                        <p
                            role="alert"
                            className="mb-3 text-sm font-medium text-red-600"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex gap-2 sm:gap-3">

                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 active:scale-95"
                        >
                            Скасувати
                        </button>

                        <button
                            type="button"
                            disabled={!selectedId}
                            onClick={handleConfirm}
                            className="flex flex-[1.5] items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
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