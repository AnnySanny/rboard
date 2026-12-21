import { useEffect, useState } from "react";

const ScrollToTopButton = () => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setVisible(window.scrollY > 600);
        };

        window.addEventListener(
            "scroll",
            handleScroll,
            { passive: true }
        );

        handleScroll();

        return () => {
            window.removeEventListener(
                "scroll",
                handleScroll
            );
        };
    }, []);

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    if (!visible) return null;

    return (
        <button
            type="button"
            onClick={scrollToTop}
            aria-label="Повернутися наверх"
            title="Наверх"
            className="rboard-scroll-top fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-brand text-on-brand shadow-elevated transition duration-200 hover:-translate-y-1 hover:shadow-elevated hover:bg-brand-hover sm:bottom-7 sm:right-7 sm:h-14 sm:w-14"
        >
            <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="m18 15-6-6-6 6" />
            </svg>
        </button>
    );
};

export default ScrollToTopButton;