import {
    useEffect,
    useState,
    useRef,
} from "react";

import {
    X,
    ArrowLeft,
    ArrowRight,
} from "lucide-react";

import { useTheme } from "../../hooks/useTheme"; import SlideOne from "./slides/SlideOne";
import SlideTwo from "./slides/SlideTwo";
import SlideThree from "./slides/SlideThree";
import SlideFour from "./slides/SlideFour";
import SlideFive from "./slides/SlideFive";

const slides = [
    SlideOne,
    SlideTwo,
    SlideThree,
    SlideFour,
    SlideFive,
];
const onboardingImages = [
    "/images/slide-1.webp",
    "/images/slide-2.webp",
    "/images/slide-3.webp",
    "/images/slide-4.webp",
    "/images/slide-5.webp",
    "/images/mobile/slide-1.webp",
    "/images/mobile/slide-2.webp",
    "/images/mobile/slide-3.webp",
    "/images/mobile/slide-4.webp",
    "/images/mobile/slide-5.webp",
];
const OnboardingModal = ({
    isOpen,
    onClose,
    onRegister,
}) => {
    const { isDark } = useTheme(); const touchStartX = useRef(null);
    const [currentSlide, setCurrentSlide] =
        useState(0);
    useEffect(() => {
        onboardingImages.forEach((src) => {
            const image = new Image();
            image.src = src;
        });
    }, []);
    const isFirst = currentSlide === 0;

    const isLast =
        currentSlide ===
        slides.length - 1;

    const CurrentSlide =
        slides[currentSlide];

    // При кожному відкритті починаємо
    // з першого слайда
    useEffect(() => {
        if (isOpen) {
            setCurrentSlide(0);
        }
    }, [isOpen]);

    // ESC + стрілки клавіатури +
    // блокування скролу сторінки
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow =
            "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose();
            }

            if (
                event.key === "ArrowRight" &&
                currentSlide <
                slides.length - 1
            ) {
                setCurrentSlide(
                    (current) =>
                        current + 1
                );
            }

            if (
                event.key === "ArrowLeft" &&
                currentSlide > 0
            ) {
                setCurrentSlide(
                    (current) =>
                        current - 1
                );
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        isOpen,
        onClose,
        currentSlide,
    ]);

    if (!isOpen) {
        return null;
    }

    const handleNext = () => {
        if (isLast) {
            onClose();
            return;
        }

        setCurrentSlide(
            (current) => current + 1
        );
    };

    const handlePrevious = () => {
        if (isFirst) {
            return;
        }

        setCurrentSlide(
            (current) => current - 1
        );
    };
    const handleTouchStart = (event) => {
        touchStartX.current =
            event.touches[0].clientX;
    };

    const handleTouchEnd = (event) => {
        if (touchStartX.current === null) {
            return;
        }

        const touchEndX =
            event.changedTouches[0].clientX;

        const distance =
            touchStartX.current - touchEndX;

        touchStartX.current = null;

        if (Math.abs(distance) < 50) {
            return;
        }

        if (
            distance > 0 &&
            currentSlide < slides.length - 1
        ) {
            setCurrentSlide(
                (current) => current + 1
            );
        }

        if (
            distance < 0 &&
            currentSlide > 0
        ) {
            setCurrentSlide(
                (current) => current - 1
            );
        }
    };
    return (
        <div
            className="
    fixed inset-0 z-[1000]
    flex items-center justify-center
    bg-overlay/60
    p-0
    backdrop-blur-sm

    md:p-3
    lg:p-4
    xl:p-5
"
            role="dialog"
            aria-modal="true"
            aria-label="Знайомство з RBoard"
        >
            <div
                className="
    relative flex
    h-[100dvh]
    w-full
    flex-col
    overflow-hidden
    bg-surface

    md:h-[min(92dvh,820px)]
    md:w-[94vw]
    md:max-w-[1280px]
    md:rounded-[24px]
    md:border
    md:border-border
    md:shadow-elevated

    lg:h-[min(90dvh,860px)]
    lg:w-[92vw]
    lg:max-w-[1400px]
    lg:rounded-[28px]

    xl:w-[90vw]
    xl:max-w-[1500px]
    xl:rounded-[32px]

    2xl:h-[min(88dvh,920px)]
    2xl:max-w-[1600px]
"
            >
                {/* ЗАКРИТИ */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Закрити"
                    className="
                        absolute right-3 top-3
                        z-50
                        flex h-10 w-10
                        items-center justify-center
                        rounded-full
                        border border-border
                        bg-surface/95
                        text-secondary
                        shadow-elevated
                        backdrop-blur
                        transition
                        hover:bg-hover
                        hover:text-primary
                        sm:right-5 sm:top-5
                        sm:h-12 sm:w-12
                    "
                >
                    <X
                        size={22}
                        strokeWidth={2}
                    />
                </button>

                <div
                    className="relative min-h-0 flex-1 overflow-hidden"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    <img
                        src={isDark ? "/logo-dark.webp" : "/logo.webp"}
                        alt="RBoard"
className="
    absolute
    left-5
    top-4
    z-50
    h-[52px]
    w-auto
    object-contain

    md:left-[4%]
    md:top-[3%]
    md:h-[56px]

    lg:left-[4.5%]
    lg:top-[3.5%]
    lg:h-[64px]

    xl:left-[5%]
    xl:top-[4%]
    xl:h-[72px]

    2xl:h-[80px]

    md:[@media(max-height:850px)]:hidden
"
                    />

                    <CurrentSlide
                        onNext={handleNext}
                        onPrevious={handlePrevious}
                        onClose={onClose}
                        onRegister={onRegister}
                    />
                </div>

                {/* НИЖНЯ НАВІГАЦІЯ */}
                <div
className="
    relative z-40
    flex h-[64px]
    shrink-0
    items-center
    justify-between
    gap-2
    border-t
    border-border
    bg-surface
    px-4

    md:h-[68px]
    md:px-5
    md:py-3

    lg:h-[72px]
    lg:px-6

    xl:h-auto
    xl:px-7
    xl:py-4
"
                >
                    {/* ПРОПУСТИТИ */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="
    rounded-xl
    px-1 py-2
    text-[12px]
    font-bold
    text-tertiary
    transition
    hover:bg-hover
    hover:text-primary

    md:px-5
    md:text-sm
"
                    >
                        Пропустити
                    </button>

                    {/* ІНДИКАТОР СЛАЙДІВ */}
                    <div
                        className="
                            absolute left-1/2
                            flex -translate-x-1/2
                            items-center gap-2
                        "
                    >
                        {slides.map(
                            (_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() =>
                                        setCurrentSlide(
                                            index
                                        )
                                    }
                                    aria-label={`Перейти до слайда ${index +
                                        1
                                        }`}
                                    className={`
                                        rounded-full
                                        transition-all
                                        ${index ===
                                            currentSlide
                                            ? "h-2.5 w-7 bg-accent"
                                            : "h-2.5 w-2.5 bg-border-strong hover:bg-tertiary"
                                        }
                                    `}
                                />
                            )
                        )}
                    </div>

                    {/* МОБІЛЬНА ПІДКАЗКА */}
                    <div className="flex items-center gap-1.5 text-[12px] font-bold text-tertiary md:hidden">
                        <ArrowLeft
                            size={14}
                            strokeWidth={2}
                        />

                        <span>Проведіть</span>

                        <ArrowRight
                            size={14}
                            strokeWidth={2}
                        />
                    </div>

                    {/* DESKTOP НАВІГАЦІЯ */}
                    <div className="hidden items-center gap-2 md:flex">
                        {!isFirst && (
                            <button
                                type="button"
                                onClick={handlePrevious}
                                className="
                flex items-center
                gap-2
                rounded-xl
                border border-border
                bg-surface
                px-4 py-2.5
                text-sm
                font-bold
                text-secondary
                transition
                hover:bg-hover
            "
                            >
                                <ArrowLeft size={17} />
                                Назад
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleNext}
                            className="
            flex items-center
            gap-2
            rounded-xl
            bg-brand
            px-6 py-2.5
            text-sm
            font-black
            text-on-brand
            shadow-card
            transition
            hover:bg-brand-hover
        "
                        >
                            {isLast ? "Готово" : "Далі"}

                            <ArrowRight size={17} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnboardingModal;