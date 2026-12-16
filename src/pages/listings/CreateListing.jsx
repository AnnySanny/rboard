import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import CreateListingForm from "../../components/listings/forms/CreateListingForm";
import { useContest } from "../../context/ContestContext";
const CreateListing = () => {
    const navigate = useNavigate();
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();

    const [tapStep, setTapStep] = useState(0);

    const tapMessages = [
        "Клікни / тапни на мене!",
        "Ще разок!",
        "Ще один раз і все...",
        "Ну добре, фінальний! 😄",
    ];

    const tapSizes = [
        "h-40 w-40 sm:h-56 sm:w-56",
        "h-32 w-32 sm:h-40 sm:w-40",
        "h-24 w-24 sm:h-28 sm:w-28",
        "h-16 w-16 sm:h-20 sm:w-20",
    ];

    const handleTapItem = async () => {
        if (
            !canCollectBoots ||
            hasFound("h9v4n7r2p8") ||
            claimingBootId
        ) {
            return;
        }

        if (tapStep < 3) {
            setTapStep((previous) =>
                Math.min(previous + 1, 3)
            );

            return;
        }

        await claimItem("h9v4n7r2p8");
    };

    const handleSuccess = () => {
        navigate("/");
    };

    return (
        <div className="min-h-screen bg-page">
            <Navbar />

            <main className="px-4 py-8 sm:px-6 sm:py-12">
                <div className="mx-auto max-w-3xl">
                    <div className="mb-7">
                        <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
                            Нове оголошення
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-3">
                            <h1 className="min-w-0 text-3xl font-black tracking-tight text-primary sm:text-4xl">
                                Додати оголошення
                            </h1>

                            {canCollectBoots && !hasFound("s6k3v9m2r8") && (
                                <button
                                    type="button"
                                    disabled={Boolean(claimingBootId)}
                                    onClick={() => claimItem("s6k3v9m2r8")}
                                    aria-label="Забрати чобіток"
                                    className="h-14 w-14 shrink-0 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-20 sm:w-20"
                                >
                                    <img
                                        src="/images/contest-boot.png"
                                        alt=""
                                        draggable={false}
                                        className="h-full w-full object-contain drop-shadow-md"
                                    />
                                </button>
                            )}
                        </div>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base">
                            Заповніть інформацію про оголошення. Після надсилання воно
                            потрапить на перевірку адміністратору. Якщо виникли проблеми,{" "}
                            <Link
                                to="/help"
                                className="font-semibold text-accent transition hover:text-brand-hover dark:hover:text-blue-300 hover:underline"
                            >
                                перегляньте розділ допомоги
                            </Link>
                            .
                        </p>
                    </div>

                    <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">
                        <CreateListingForm
                            onSuccess={handleSuccess}
                        />
                    </div>
                    {canCollectBoots && !hasFound("h9v4n7r2p8") && (

                        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 py-4">

                            <div
                                key={tapStep}
                                aria-live="polite"
                                className="rounded-2xl border border-blue-100 bg-white px-5 py-2.5 text-center text-sm font-bold text-accent shadow-md sm:text-base"
                            >

                                {claimingBootId === "h9v4n7r2p8"
                                    ? "Забираємо чобіток..."
                                    : tapMessages[tapStep]}

                            </div>

                            <button
                                type="button"
                                disabled={Boolean(claimingBootId)}
                                onClick={handleTapItem}
                                aria-label={tapMessages[tapStep]}
                                className={`${tapSizes[tapStep]} max-w-full shrink-0 cursor-pointer touch-manipulation select-none transition-all duration-500 ease-in-out active:scale-90 disabled:opacity-50 motion-reduce:transition-none`}
                            >

                                <img
                                    src="/images/contest-boot.png"
                                    alt=""
                                    draggable={false}
                                    className="pointer-events-none h-full w-full object-contain drop-shadow-lg"
                                />

                            </button>

                        </div>

                    )}
                </div>
            </main>
            <Footer />
        </div>

    );
};

export default CreateListing;