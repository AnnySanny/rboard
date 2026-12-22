import { useEffect, useRef, useState } from "react";

import {
    MessageCircle,
    Send,
    X,
    LayoutTemplate,
} from "lucide-react";


const SERVICES = [
    "Лендінг для бізнесу",
    "Редизайн сайту",
    "Допрацювання сайту",
    "Поки не визначився",
];

const DEADLINES = [
    "Якнайшвидше",
    "Протягом місяця",
    "Не визначився",
];


function InquiryOptions({
    title,
    name,
    options,
    value,
    onChange,
    disabled,
}) {

    return (

        <fieldset
            disabled={disabled}
            className="space-y-2"
        >

            <legend className="mb-2 text-sm font-semibold text-primary">

                {title}

            </legend>

            <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">

                {options.map((option) => (

                    <label
                        key={option}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm leading-snug transition ${value === option
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-muted text-secondary hover:border-accent-border"
                            }`}
                    >

                        <input
                            type="radio"
                            name={name}
                            value={option}
                            checked={value === option}
                            onChange={() => onChange(option)}
                            className="h-4 w-4 shrink-0"
                            style={{
                                accentColor: "rgb(var(--color-brand))",
                            }}
                        />

                        {option}

                    </label>

                ))}

            </div>

        </fieldset>

    );
}


export default function WebDevelopmentInquiryModal({
    onClose,
    onConfirm,
    referenceProject = null,
}) {

    const dialogRef = useRef(null);

    const submittingRef = useRef(false);

    const [service, setService] = useState("");

    const [deadline, setDeadline] = useState("");

    const [details, setDetails] = useState("");

    const [submitting, setSubmitting] = useState(false);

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


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (
            !service ||
            !deadline ||
            submittingRef.current
        ) {
            return;
        }

        const message = [

            "Вітаю! Цікавить веброзробка.",

            "",

            `Що потрібно: ${service}`,

            `Терміни: ${deadline}`,

            ...(details.trim()
                ? [`Побажання: ${details.trim()}`]
                : []),

        ].join("\n");


        submittingRef.current = true;
        setSubmitting(true);
        setError("");

        try {

            const messageWithReference = referenceProject
                ? [
                    message,
                    "",
                    "Хочу проєкт у схожому стилі:",
                    referenceProject.title,
                    referenceProject.url,
                ].join("\n")
                : message;

            const result = await onConfirm(messageWithReference);

            if (typeof result === "string") {

                setError(result);

            } else if (result === false) {

                setError("Не вдалося надіслати запит.");

            } else {

                onClose();

            }

        } catch (error) {

            console.error(error);

            setError(
                "Не вдалося надіслати запит. Спробуйте ще раз."
            );

        } finally {

            submittingRef.current = false;
            setSubmitting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="web-inquiry-title"
            onCancel={(event) => {

                event.preventDefault();

                if (!submitting) onClose();

            }}
            className="fixed inset-0 m-auto w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-4 text-left shadow-elevated outline-none backdrop:bg-overlay/50 backdrop:backdrop-blur-sm sm:p-6"
            style={{
                maxHeight: "90dvh",
            }}
        >

            {/* Заголовок */}

            <div className="mb-5 flex items-center gap-2">

                <MessageCircle
                    size={22}
                    className="shrink-0 text-accent"
                />

                <h2
                    id="web-inquiry-title"
                    className="min-w-0 flex-1 text-lg font-bold text-primary"
                >

                    Обговорити проєкт

                </h2>

                <button
                    type="button"
                    disabled={submitting}
                    onClick={onClose}
                    aria-label="Закрити"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-hover"
                >

                    <X size={20} />

                </button>

            </div>


            <form
                onSubmit={handleSubmit}
                className="space-y-4"
            >
                {referenceProject && (

                    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-accent-border bg-accent-soft p-3">

                        <LayoutTemplate
                            size={20}
                            strokeWidth={1.8}
                            className="mt-0.5 shrink-0 text-accent"
                        />

                        <div className="min-w-0 flex-1">

                            <p className="text-xs font-medium text-accent">
                                Вибраний приклад
                            </p>

                            <p className="mt-1 break-words text-sm font-semibold text-primary">
                                {referenceProject.title}
                            </p>

                            <p className="mt-0.5 truncate text-xs text-secondary">
                                {referenceProject.url}
                            </p>

                        </div>

                    </div>

                )}
                <InquiryOptions
                    title="Що вам потрібно?"
                    name="service"
                    options={SERVICES}
                    value={service}
                    onChange={setService}
                    disabled={submitting}
                />


                <InquiryOptions
                    title="Коли потрібен результат?"
                    name="deadline"
                    options={DEADLINES}
                    value={deadline}
                    onChange={setDeadline}
                    disabled={submitting}
                />


                <textarea
                    value={details}
                    onChange={(event) =>
                        setDetails(event.target.value)
                    }
                    disabled={submitting}
                    rows={2}
                    maxLength={350}
                    placeholder="Додаткові побажання (необов'язково)"
                    aria-label="Додаткові побажання"
                    className="w-full resize-none rounded-xl border border-border bg-input px-3 py-2.5 text-base text-primary outline-none transition placeholder:text-placeholder focus:border-accent sm:text-sm"
                />


                {error && (

                    <p
                        role="alert"
                        className="text-xs font-medium text-danger"
                    >

                        {error}

                    </p>

                )}


                <button
                    type="submit"
                    disabled={
                        !service ||
                        !deadline ||
                        submitting
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-on-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
                >

                    <Send size={17} />

                    {submitting
                        ? "Надсилання..."
                        : "Надіслати запит"}

                </button>

            </form>

        </dialog>

    );

}