import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
    X,
    CircleX,
    Info,
    LoaderCircle,
} from "lucide-react";

const CANCELLATION_REASONS = [
    "Некоректна категорія оголошення",
    "Недостатньо інформації в оголошенні",
    "Некоректні або відсутні контактні дані",
    "Дубль іншого оголошення",
    "Неякісні або невідповідні фотографії",
    "Порушення правил платформи",
    "Заборонені товари або послуги",
];

const MAX_CUSTOM_REASON_LENGTH = 500;

export default function ListingCancellationModal({
    listing,
    onClose,
    onConfirm,
    isSubmitting = false,
}) {
    const [selectedReasons, setSelectedReasons] =
        useState([]);

    const [customReason, setCustomReason] =
        useState("");

    const toggleReason = (reason) => {
        setSelectedReasons((previous) =>
            previous.includes(reason)
                ? previous.filter((item) => item !== reason)
                : [...previous, reason]
        );
    };

    const finalReason = [
        ...selectedReasons,
        customReason.trim(),
    ]
        .filter(Boolean)
        .join("\n");

    const canSubmit =
        Boolean(finalReason) && !isSubmitting;

    useEffect(() => {
        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, []);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;

            event.preventDefault();
            event.stopPropagation();

            if (!isSubmitting) {
                onClose();
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );
        };
    }, [onClose, isSubmitting]);

    if (!listing) return null;

    return createPortal(

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">

            <form
                role="dialog"
                aria-modal="true"
                aria-labelledby="listing-cancellation-title"
                onSubmit={(event) => {
                    event.preventDefault();

                    if (canSubmit) {
                        onConfirm(finalReason);
                    }
                }}
                className="flex max-h-[calc(100dvh-24px)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90dvh]"
            >

                {/* Заголовок */}
                <div className="flex shrink-0 items-start gap-3 border-b border-slate-100 p-5">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <CircleX size={25} />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2
                            id="listing-cancellation-title"
                            className="text-lg font-bold text-slate-900"
                        >
                            Скасування оголошення
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                            Вкажіть причину скасування
                        </p>

                    </div>

                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={onClose}
                        aria-label="Закрити"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* Вміст */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">

                        <p className="text-xs text-slate-500">
                            Оголошення
                        </p>

                        <p className="mt-1 break-words text-sm font-bold text-slate-900">
                            {listing.title || "Без назви"}
                        </p>

                    </div>

                    {/* Готові причини */}
                    <div>

                        <h3 className="text-sm font-bold text-slate-900">
                            Причини скасування
                        </h3>

                        <p className="mb-3 mt-1 text-xs text-slate-500">
                            Можна обрати декілька варіантів.
                        </p>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                            {CANCELLATION_REASONS.map((reason) => {

                                const selected =
                                    selectedReasons.includes(reason);

                                return (
                                    <label
                                        key={reason}
                                        className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 transition ${
                                            selected
                                                ? "border-blue-300 bg-blue-50"
                                                : "border-slate-200 hover:border-blue-200 hover:bg-slate-50"
                                        }`}
                                    >

                                        <input
                                            type="checkbox"
                                            checked={selected}
                                            disabled={isSubmitting}
                                            onChange={() => toggleReason(reason)}
                                            className="h-4 w-4 shrink-0 accent-blue-600"
                                        />

                                        <span className="text-sm font-medium text-slate-700">
                                            {reason}
                                        </span>

                                    </label>
                                );
                            })}

                        </div>

                    </div>

                    {/* Власна причина */}
                    <div>

                        <label
                            htmlFor="custom-cancellation-reason"
                            className="mb-2 block text-sm font-bold text-slate-900"
                        >
                            Власна причина або уточнення
                        </label>

                        <textarea
                            id="custom-cancellation-reason"
                            value={customReason}
                            disabled={isSubmitting}
                            onChange={(event) =>
                                setCustomReason(event.target.value)
                            }
                            maxLength={MAX_CUSTOM_REASON_LENGTH}
                            rows={2}
                            placeholder="Вкажіть додаткову інформацію..."
                            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                        />

                        <p className="mt-1 text-right text-xs text-slate-400">

                            {customReason.length} / {MAX_CUSTOM_REASON_LENGTH}

                        </p>

                    </div>

                    {/* Пояснення */}
                    <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3">

                        <Info
                            size={17}
                            className="mt-0.5 shrink-0 text-blue-600"
                        />

                        <p className="text-xs leading-5 text-blue-700">
                            Автор оголошення зможе переглянути
                            причину скасування в особистому кабінеті.
                        </p>

                    </div>

                </div>

                {/* Кнопки */}
                <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 p-4 sm:flex-row sm:justify-end">

                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        Назад
                    </button>

                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        {isSubmitting && (
                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />
                        )}

                        {isSubmitting
                            ? "Скасування..."
                            : "Скасувати оголошення"}

                    </button>

                </div>

            </form>

        </div>,

        document.body
    );
}