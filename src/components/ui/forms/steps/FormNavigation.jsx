import {
    ArrowLeft,
    ArrowRight,
    Send,
    Eye,
    LoaderCircle,
} from "lucide-react";

const FormNavigation = ({
    isFirstStep,
    isLastStep,
    isFullMode = false,
    onBack,
    onNext,
    onPreview,
    submitting = false,
    submitLabel = "Відправити",
}) => {

    const showSubmit = isLastStep || isFullMode;

    return (
        <div className="space-y-3 pt-2">

            <div className="flex items-center gap-3">

                {/* Назад */}

                {!isFirstStep && !isFullMode && (
                    <button
                        type="button"
                        onClick={onBack}
                        disabled={submitting}
                        aria-label="Назад"
                        className="flex h-12 shrink-0
                            items-center justify-center gap-2
                            rounded-xl border border-border
                            bg-surface px-4 text-sm font-semibold
                            text-secondary transition
                            hover:bg-hover hover:text-primary
                            active:scale-[0.98]
                            disabled:opacity-50
                            sm:h-14 sm:px-6"
                    >

                        <ArrowLeft size={19} />

                        <span className="hidden sm:inline">
                            Назад
                        </span>

                    </button>
                )}

                {/* Далі */}

                {!showSubmit && (
                    <button
                        key="next"
                        type="button"
                        onClick={onNext}
                        disabled={submitting}
                        className="flex h-12 flex-1
                            items-center justify-center gap-2
                            rounded-xl bg-brand px-5
                            text-sm font-bold text-on-brand
                            transition hover:bg-brand-hover
                            active:scale-[0.98]
                            disabled:cursor-not-allowed
                            disabled:opacity-60
                            sm:h-14 sm:text-base"
                    >

                        Далі

                        <ArrowRight size={19} />

                    </button>
                )}

                {/* Перегляд */}

                {showSubmit && onPreview && (
                    <button
                        type="button"
                        onClick={onPreview}
                        disabled={submitting}
                        aria-label="Переглянути оголошення"
                        className="flex h-12 shrink-0
                            items-center justify-center gap-2
                            rounded-xl border border-accent-border
                            bg-accent-soft px-4 text-sm
                            font-semibold text-accent transition
                            hover:opacity-80 active:scale-[0.98]
                            disabled:opacity-50
                            sm:h-14 sm:px-6"
                    >

                        <Eye size={20} />

                        <span className="hidden sm:inline">
                            Переглянути
                        </span>

                    </button>
                )}

                {/* Відправити */}

                {showSubmit && (
                    <button
                        key="submit"
                        type="submit"
                        disabled={submitting}
                        className="flex h-12 flex-1
                            items-center justify-center gap-2
                            rounded-xl bg-brand px-4
                            text-sm font-bold text-on-brand
                            transition hover:bg-brand-hover
                            active:scale-[0.98]
                            disabled:cursor-not-allowed
                            disabled:opacity-60
                            sm:h-14 sm:text-base"
                    >

                        {submitting ? (
                            <>
                                <LoaderCircle
                                    size={19}
                                    className="animate-spin"
                                />

                                Надсилання...
                            </>
                        ) : (
                            <>
                                <Send size={18} />

                                {submitLabel}
                            </>
                        )}

                    </button>
                )}

            </div>

        </div>
    );
};

export default FormNavigation;