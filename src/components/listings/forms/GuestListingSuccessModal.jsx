import { useEffect, useRef } from "react";

import {
    X,
    Infinity as InfinityIcon,
    Images,
    Link2,
    MessagesSquare,
    ChartNoAxesCombined,
    CircleCheck,
    ArrowRight,
} from "lucide-react";


// =========================================
// ПЕРЕВАГИ РЕЄСТРАЦІЇ
// =========================================

const BENEFITS = [
    {
        icon: InfinityIcon,
        title: "Публікація без гостьового ліміту",
    },
    {
        icon: Images,
        title: "До 10 фотографій в оголошенні",
    },
    {
        icon: Link2,
        title: "До 5 додаткових посилань",
    },
    {
        icon: MessagesSquare,
        title: "Додаткові контакти та чати",
    },
    {
        icon: ChartNoAxesCombined,
        title: "Статистика ваших оголошень",
    },
];


// =========================================
// МОДАЛЬНЕ ВІКНО
// =========================================

const GuestListingSuccessModal = ({
    attemptsLeft,
    onClose,
    onRegister,
}) => {

    const dialogRef = useRef(null);

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog) return;

        if (!dialog.open) {
            dialog.showModal();
        }

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };

    }, []);


const getAttemptsLabel = () => {

    if (attemptsLeft === 0) {
        return "Гостьовий ліміт вичерпано";
    }

    return "Ще можна подати без реєстрації";

};


    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="guest-success-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className="fixed inset-0 m-auto
                max-h-[92dvh] w-[calc(100%-2rem)]
                max-w-[420px] overflow-y-auto
                rounded-3xl border border-border
                bg-surface p-0 text-primary
                shadow-2xl
                backdrop:bg-black/50
                backdrop:backdrop-blur-sm"
        >

            <div className="relative px-5 pb-6 pt-6 sm:p-8">

                {/* Кнопка закриття */}

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Закрити"
                    className="absolute right-4 top-4
                        flex h-9 w-9 items-center
                        justify-center rounded-xl
                        bg-muted text-tertiary
                        transition hover:bg-hover
                        hover:text-primary
                        active:scale-95"
                >

                    <X size={19} />

                </button>


                {/* Кількість доступних оголошень */}

                <div className="text-center">

                    <div
                        className="text-[76px] font-black
                            leading-none tracking-tight
                            text-accent sm:text-[92px]"
                    >
                        {attemptsLeft}
                    </div>

                    <p
                        className="mt-2 text-sm
                            font-semibold text-secondary
                            sm:text-base"
                    >
                        {getAttemptsLabel()}
                    </p>

                </div>


                {/* Успішне відправлення */}

                <div
                    className="mx-auto mt-5 flex
                        w-fit items-center justify-center
                        gap-2 rounded-xl bg-success-soft
                        px-3 py-2 text-center
                        text-xs font-semibold text-success"
                >

                    <CircleCheck
                        size={17}
                        className="shrink-0"
                    />

                    <span>
                        Оголошення надіслано на перевірку
                    </span>

                </div>


                {/* Розділювач */}

                <div className="my-6 h-px bg-border" />


                {/* Заголовок */}

                <div className="text-center">

                    <h2
                        id="guest-success-title"
                        className="text-lg font-bold
                            text-primary sm:text-xl"
                    >
                        Хочете більше можливостей?
                    </h2>

                    <p className="mt-1 text-sm text-secondary">
                        Створіть безкоштовний акаунт
                    </p>

                </div>


                {/* Переваги */}

                <div className="my-5 space-y-3">

                    {BENEFITS.map((benefit) => {

                        const Icon = benefit.icon;

                        return (
                            <div
                                key={benefit.title}
                                className="flex items-center gap-3"
                            >

                                <div
                                    className="flex h-9 w-9
                                        shrink-0 items-center
                                        justify-center rounded-xl
                                        bg-accent-soft text-accent"
                                >

                                    <Icon
                                        size={18}
                                        strokeWidth={1.9}
                                    />

                                </div>

                                <span
                                    className="text-[13px]
                                        font-medium text-primary
                                        sm:text-sm"
                                >
                                    {benefit.title}
                                </span>

                            </div>
                        );

                    })}

                </div>


                {/* Реєстрація */}

                <button
                    type="button"
                    onClick={onRegister}
                    className="flex w-full items-center
                        justify-center gap-2 rounded-xl
                        bg-brand px-4 py-3.5
                        text-sm font-bold text-on-brand
                        shadow-lg shadow-brand/20
                        transition-all duration-200
                        hover:bg-brand-hover
                        active:scale-[0.98]
                        sm:text-base"
                >

                    Зареєструватися безкоштовно

                    <ArrowRight
                        size={19}
                        strokeWidth={2}
                    />

                </button>

            </div>

        </dialog>
    );
};

export default GuestListingSuccessModal;