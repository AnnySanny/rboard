import { useEffect, useState } from "react";
import { X } from "lucide-react";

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

const AnimatedSearchInput = ({
    search,
    setSearch,
}) => {
    const [searchPlaceholder, setSearchPlaceholder] =
        useState("");

    useEffect(() => {
        let phraseIndex = 0;
        let charIndex = 0;
        let timeoutId;

        const typePhrase = () => {
            const currentPhrase =
                searchPhrases[phraseIndex];

            if (charIndex < currentPhrase.length) {
                charIndex++;

                setSearchPlaceholder(
                    currentPhrase.slice(0, charIndex)
                );

                timeoutId = setTimeout(
                    typePhrase,
                    100
                );

                return;
            }

            timeoutId = setTimeout(() => {
                setSearchPlaceholder("");

                phraseIndex =
                    (phraseIndex + 1) %
                    searchPhrases.length;

                charIndex = 0;

                timeoutId = setTimeout(
                    typePhrase,
                    300
                );
            }, 2000);
        };

        typePhrase();

        return () => {
            clearTimeout(timeoutId);
        };
    }, []);

    return (
        <div className="relative flex-1">

            <svg
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-tertiary"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
            </svg>

            <input
                type="text"
                value={search}
                onChange={(event) =>
                    setSearch(event.target.value)
                }
                placeholder={searchPlaceholder}
                aria-label="Пошук оголошень"
                className="h-11 w-full rounded-xl border border-border bg-input pl-12 pr-10 text-sm text-primary shadow-card outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/15"
            />

            {search.trim() !== "" && (
                <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Очистити пошук"
                    className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-tertiary transition hover:bg-hover hover:text-primary"
                >
                    <X size={16} strokeWidth={2} />
                </button>
            )}

        </div>
    );
};

export default AnimatedSearchInput;