
import { useEffect, useState } from "react";
import {
    collection,
    onSnapshot,
    orderBy,
    query,
} from "firebase/firestore";
import Swal from "sweetalert2";
import {
    ArrowUpRight,
    HeartHandshake,
    Wallet,
    ExternalLink,
    AlertCircle,
} from "lucide-react";

import { db } from "../../firebase";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import fundraisersBackground from "../../image/fundraisers-background.webp";
import { useContest } from "../../context/ContestContext";
// Форматування суми
const formatMoney = (amount) => {
    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    return new Intl.NumberFormat("uk-UA", {
        style: "currency",
        currency: "UAH",
        maximumFractionDigits: 0,
    }).format(value);
};

// Перевірка зовнішнього посилання
const getSafeBankUrl = (value) => {
    try {
        const url = new URL(value);

        if (
            url.protocol !== "https:" &&
            url.protocol !== "http:"
        ) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
};

// Окремий блок благодійного збору
const FundraiserCard = ({ fundraiser, showItem = false }) => {
    const bankUrl = getSafeBankUrl(fundraiser.bankUrl);
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    return (
        <article className="overflow-hidden rounded-[24px] border border-border bg-surface shadow-card">
            <div className="grid lg:grid-cols-[1fr_1.05fr]">
                {/* Ліва частина — інформація */}
                <div className="flex flex-col bg-muted/80 p-6 sm:p-9 lg:p-10">
                    <h2 className="break-words text-2xl font-black leading-tight tracking-tight text-primary sm:text-3xl">
                        {fundraiser.purpose}
                    </h2>

                    <div className="mt-7">
                        <p className="text-sm font-semibold text-tertiary">
                            Для кого:
                        </p>

                        <p className="mt-2 break-words text-xl font-bold leading-snug text-primary sm:text-2xl">
                            {fundraiser.recipient}
                        </p>
                    </div>

                    <div className="mt-7 flex items-center justify-between gap-3 rounded-2xl border border-blue-100 dark:border-accent-border bg-surface dark:bg-accent-soft p-5 shadow-card">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 text-sm font-semibold text-accent">
                                <Wallet size={18} />
                                Необхідна сума
                            </div>

                            <p className="mt-3 break-words text-3xl font-black tracking-tight text-accent sm:text-4xl">
                                {formatMoney(fundraiser.amount)}
                            </p>
                        </div>

                        {showItem && canCollectBoots && !hasFound("a8n4v7q2m6") && (
                            <button
                                type="button"
                                disabled={Boolean(claimingBootId)}
                                onClick={() => claimItem("a8n4v7q2m6")}
                                aria-label="Забрати чобіток"
                                className="h-16 w-16 shrink-0 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-20 sm:w-20"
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

                    {fundraiser.description && (
                        <div className="mt-7">
                            <h3 className="text-base font-bold text-primary">
                                Про збір
                            </h3>

                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-secondary sm:text-base">
                                {fundraiser.description}
                            </p>
                        </div>
                    )}

                    <p className="mt-auto pt-8 text-xs leading-5 text-tertiary">
                        Пожертва здійснюється безпосередньо
                        через платіжну сторінку за посиланням
                        організатора збору.
                    </p>
                </div>

                {/* Права частина — перехід до банки */}
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-10">
                    <div className="mb-7 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                            <HeartHandshake size={28} />
                        </div>

                        <h3 className="text-xl font-black text-primary sm:text-2xl">
                            Підтримати збір
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-tertiary">
                            Ви можете перейти до офіційної
                            платіжної сторінки та зробити внесок.
                        </p>
                    </div>

                    {/* Блок, стилізований під платіжну форму */}
                    <div className="rounded-[20px] border border-accent-border bg-accent-soft/40 dark:bg-accent-soft/60 p-5 sm:p-7">
                        <p className="text-center text-sm leading-6 text-secondary">
                            Натисніть кнопку нижче, щоб
                            відкрити банку та обрати суму внеску.
                        </p>

                        {bankUrl ? (
                            <a
                                href={bankUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-4 text-base font-bold text-on-brand shadow-card transition-all duration-200 hover:bg-brand-hover hover:shadow-elevated active:scale-[0.98]"
                            >
                                Перейти до банки
                                <ArrowUpRight size={20} />
                            </a>
                        ) : (
                            <div className="mt-6 rounded-xl bg-slate-100 dark:bg-hover p-4 text-center text-sm text-tertiary">
                                Посилання на банку недоступне
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-tertiary">
                        <ExternalLink size={14} />
                        Оплата відкриється на зовнішньому сайті
                    </div>
                </div>
            </div>
        </article>
    );
};

const Fundraisers = () => {
    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();

    const [movingStep, setMovingStep] = useState(0);

    const showMovingItem =
        canCollectBoots &&
        !hasFound("t8m5q2v7n4");

    const handleMovingClick = async () => {
        if (!showMovingItem || claimingBootId) return;

        if (movingStep < 2) {
            const hints = [
                "Шукай мене там, де закінчуються благодійні збори.",
                "Повернись туди, де починається список зборів.",
            ];

            setMovingStep((previous) => Math.min(previous + 1, 2));

            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "info",
                title: movingStep === 0
                    ? "Йой, чобіток утік! 😄"
                    : "Майже спіймав мене!",
                text: hints[movingStep],
                showConfirmButton: false,
                showCloseButton: true,
                timer: 5000,
                timerProgressBar: true,
            });

            return;
        }

        await claimItem("t8m5q2v7n4");
    };
    const renderMovingItem = (step, size) => {
        if (!showMovingItem || movingStep !== step) {
            return null;
        }

        return (
            <button
                type="button"
                disabled={Boolean(claimingBootId)}
                onClick={handleMovingClick}
                aria-label="Забрати чобіток"
                className={`${size} shrink-0 cursor-pointer touch-manipulation select-none transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50`}
            >
                <img
                    src="/images/contest-boot.png"
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain drop-shadow-lg"
                />
            </button>
        );
    };
    const [fundraisers, setFundraisers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const q = query(
            collection(db, "fundraisers"),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const data = snapshot.docs.map((item) => ({
                    id: item.id,
                    ...item.data(),
                }));

                setFundraisers(data);
                setError("");
                setLoading(false);
            },
            (err) => {
                console.error(
                    "Помилка завантаження зборів:",
                    err
                );

                setError(
                    "Не вдалося завантажити благодійні збори."
                );
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-muted dark:bg-page">
            {/* Навбар */}
            <Navbar />

            <main className="flex-1">
                {/* Заголовок */}
                {/* Заголовок із фоновим зображенням */}
                <section
                    className="
        relative flex min-h-[360px]
        items-center justify-center
        bg-cover bg-center bg-no-repeat
        sm:min-h-[430px]
        md:min-h-[500px] md:bg-fixed
    "
                    style={{
                        backgroundImage: `url(${fundraisersBackground})`,
                    }}
                >
                    {/* Затемнення фонового фото */}
                    <div className="absolute inset-0 bg-slate-950/50" />

                    {/* Плавне затемнення знизу */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-950/40" />

                    {/* Заголовок і опис */}
                    <div className="relative z-10 mx-auto max-w-5xl px-5 text-center sm:px-6">
                        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
                            <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl md:text-7xl">
                                Благодійні збори
                            </h1>

                            {renderMovingItem(
                                0,
                                "h-16 w-16 sm:h-24 sm:w-24"
                            )}
                        </div>

                        <p className="mx-auto mt-5 max-w-3xl text-lg font-medium leading-8 text-white sm:mt-7 sm:text-2xl sm:leading-10">
                            Підтримуйте важливі ініціативи Рахова та району.
                            Кожен внесок має значення.
                        </p>
                    </div>
                </section>

                {/* Збори */}
                <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                    {showMovingItem && movingStep === 2 && (
                        <div className="mb-8 flex justify-end">
                            {renderMovingItem(
                                2,
                                "h-14 w-14 sm:h-20 sm:w-20"
                            )}
                        </div>
                    )}
                    {loading && (
                        <div className="space-y-6">
                            {[1, 2].map((item) => (
                                <div
                                    key={item}
                                    className="h-96 animate-pulse rounded-3xl bg-slate-200/60 dark:bg-hover/70"
                                />
                            ))}
                        </div>
                    )}

                    {!loading && error && (
                        <div className="mx-auto max-w-lg rounded-2xl border border-danger-border bg-surface dark:bg-danger-soft p-8 text-center shadow-card">
                            <AlertCircle className="mx-auto mb-3 text-danger" size={36} />

                            <p className="font-semibold text-primary">
                                {error}
                            </p>
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        fundraisers.length === 0 && (
                            <div className="rounded-3xl border border-border bg-surface px-6 py-16 text-center shadow-card">
                                <HeartHandshake
                                    size={42}
                                    className="mx-auto mb-4 text-accent"
                                />

                                <h2 className="text-xl font-bold text-primary">
                                    Наразі зборів немає
                                </h2>

                                <p className="mt-2 text-sm text-tertiary">
                                    Нові благодійні збори
                                    з'являться тут.
                                </p>
                            </div>
                        )}

                    {!loading &&
                        !error &&
                        fundraisers.length > 0 && (
                            <div className="space-y-8">
                                {fundraisers.map((fundraiser, index) => (
                                    <FundraiserCard
                                        key={fundraiser.id}
                                        fundraiser={fundraiser}
                                        showItem={index === 0}
                                    />
                                ))}
                            </div>
                        )}
                    {showMovingItem && movingStep === 1 && (
                        <div className="mt-8 flex justify-center sm:mt-12">
                            {renderMovingItem(
                                1,
                                "h-20 w-20 sm:h-28 sm:w-28"
                            )}
                        </div>
                    )}
                </section>
            </main>

            {/* Футер */}
            <Footer />
        </div>
    );
};

export default Fundraisers;
