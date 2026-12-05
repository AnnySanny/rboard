import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, CheckCircle2 } from "lucide-react";

const STEPS = [
    {
        progress: 10,
        text: "Перевіряємо введені дані...",
    },
    {
        progress: 30,
        text: "Обробляємо фотографії...",
    },
    {
        progress: 50,
        text: "Готуємо дані оголошення...",
    },
    {
        progress: 70,
        text: "Зберігаємо оголошення...",
    },
    {
        progress: 95,
        text: "Очікуємо завершення операції...",
    },
];

export default function PartnerListingProgressModal({
    title = "Збереження оголошення",
    success = false,
    successTitle = "Успішно збережено!",
    successDescription = "Операцію успішно завершено.",
}) {

    const dialogRef = useRef(null);

    const [step, setStep] = useState(0);

    // Відкриття модального вікна

    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };
    }, []);

    // Імітація прогресу

    useEffect(() => {

        if (success) return;

        const timer = setInterval(() => {

            setStep((previous) =>
                Math.min(previous + 1, STEPS.length - 1)
            );

        }, 1200);

        return () => clearInterval(timer);

    }, [success]);

    const progress = success
        ? 100
        : STEPS[step].progress;

    return createPortal(

        <dialog
            ref={dialogRef}
            onCancel={(event) => event.preventDefault()}
            aria-label={success ? successTitle : title}
            className="fixed inset-0 m-auto w-11/12 max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl backdrop:bg-slate-900/50"
        >

            {/* Іконка */}

            <div
                className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${
                    success
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-blue-50 text-[#2861ed]"
                }`}
            >
                {success ? (
                    <CheckCircle2 size={34} strokeWidth={1.8} />
                ) : (
                    <LoaderCircle
                        size={34}
                        strokeWidth={1.8}
                        className="animate-spin"
                    />
                )}
            </div>

            {/* Заголовок */}

            <h2 className="text-lg font-semibold text-slate-900">
                {success ? successTitle : title}
            </h2>

            {/* Поточний етап */}

            <p
                aria-live="polite"
                className="mt-2 min-h-10 text-sm leading-5 text-slate-500"
            >
                {success
                    ? successDescription
                    : STEPS[step].text}
            </p>

            {/* Прогрес */}

            <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">

                <div className="mb-3 flex items-center justify-between">

                    <span className="text-xs text-slate-500">
                        Орієнтовний прогрес
                    </span>

                    <span
                        className={`text-sm font-semibold tabular-nums ${
                            success
                                ? "text-emerald-600"
                                : "text-[#2861ed]"
                        }`}
                    >
                        {progress}%
                    </span>

                </div>

                <div
                    role="progressbar"
                    aria-label="Прогрес збереження"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    className="h-2 overflow-hidden rounded-full bg-slate-200"
                >

                    <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                            success
                                ? "bg-emerald-500"
                                : "bg-[#2861ed]"
                        }`}
                        style={{
                            width: `${progress}%`,
                        }}
                    />

                </div>

            </div>

            <p className="mt-4 text-xs leading-5 text-slate-400">
                {success
                    ? "Готово!"
                    : "Будь ласка, не закривайте сторінку."}
            </p>

        </dialog>,

        document.body
    );

}