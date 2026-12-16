import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";

import {
    Settings,
    X,
    Check,
    CircleHelp,
    Repeat,
    Wallet,
    ChartNoAxesCombined,
    Lightbulb,
    ClipboardList,
    Info,
    LoaderCircle,
    AlertCircle,
} from "lucide-react";

import {
    doc,
    getDocFromServer,
    runTransaction,
    serverTimestamp,
} from "firebase/firestore";

import { db } from "../../../firebase";

import {
    PARTNER_FEATURES,
    PARTNER_PAYMENT_TYPES,
    getPartnerPaymentType,
} from "../../../utils/partners/adminPartnerUtils";


// =====================================
// ОФОРМЛЕННЯ ПОСЛУГ
// =====================================

const SERVICE_UI = {

    analytics: {
        Icon: ChartNoAxesCombined,
        description:
            "Статистика та ефективність оголошень",
        color: "bg-accent-soft text-accent",
    },

    recommendations: {
        Icon: Lightbulb,
        description:
            "Поради щодо покращення оголошень",
        color: "bg-warning-soft text-warning",
    },

    administration: {
        Icon: ClipboardList,
        description:
            "Ведення оголошень командою RBoard",
        color: "bg-success-soft text-success",
    },

};


const PAYMENT_ICONS = {

    unknown: CircleHelp,

    barter: Repeat,

    paid: Wallet,

};


// =====================================
// КОМПОНЕНТ ПЕРЕМИКАЧА ПОСЛУГИ
// =====================================

const ServiceSwitch = ({
    item,
    enabled,
    onChange,
    disabled,
}) => {

    const ui = SERVICE_UI[item.key];

    const Icon = ui.Icon;

    return (

        <label
            className={`flex items-center gap-3 rounded-xl border p-3 transition-all duration-200
                ${disabled
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer"
                }
                ${enabled
                    ? "border-accent-border bg-accent-soft/30"
                    : "border-border bg-surface hover:border-accent-border hover:bg-hover/70"
                }`}
        >

            {/* Іконка послуги */}

            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ui.color}`}>

                <Icon
                    size={21}
                    strokeWidth={1.8}
                />

            </div>


            {/* Назва та опис */}

            <div className="min-w-0 flex-1">

                <p className="text-sm font-medium leading-5 text-primary">

                    {item.label}

                </p>

                <p className="mt-0.5 text-[11px] leading-4 text-tertiary">

                    {ui.description}

                </p>

            </div>


            {/* Перемикач */}

            <div className="relative shrink-0">

                <input
                    type="checkbox"
                    role="switch"
                    checked={enabled}
                    disabled={disabled}
                    onChange={(event) =>
                        onChange(event.target.checked)
                    }
                    aria-label={item.label}
                    className="peer sr-only"
                />

                <div className="h-6 w-11 rounded-full bg-border-strong transition-colors duration-200 peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30" />

                <div className="pointer-events-none absolute left-1 top-1 h-4 w-4 rounded-full bg-on-brand shadow-card transition-transform duration-200 peer-checked:translate-x-5" />

            </div>

        </label>

    );
};


// =====================================
// ОСНОВНА МОДАЛКА
// =====================================

const AdminPartnerSettingsModal = ({
    partner,
    onClose,
    onSaved,
}) => {

    const dialogRef = useRef(null);

    const submittingRef = useRef(false);

    const titleId = useId();


    const [initialData, setInitialData] =
        useState(null);

    const [paymentType, setPaymentType] =
        useState("unknown");

    const [services, setServices] =
        useState({
            analytics: false,
            recommendations: false,
            administration: false,
        });

    const [loading, setLoading] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");


    const partnerId = partner.id;


    // =====================================
    // ВІДКРИТТЯ МОДАЛКИ
    // =====================================

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {

            if (dialog.open) {
                dialog.close();
            }

            document.body.style.overflow =
                previousOverflow;

        };

    }, []);


    // =====================================
    // ЗАВАНТАЖЕННЯ НАЛАШТУВАНЬ
    // =====================================

    useEffect(() => {

        let active = true;

        const loadSettings = async () => {

            setLoading(true);
            setError("");
            setInitialData(null);

            try {

                const snapshot =
                    await getDocFromServer(
                        doc(
                            db,
                            "partners",
                            partnerId
                        )
                    );

                if (!snapshot.exists()) {

                    throw new Error(
                        "Партнера не знайдено."
                    );

                }

                if (!active) return;

                const data = snapshot.data();

                setInitialData(data);

                setPaymentType(
                    getPartnerPaymentType(data)
                );

                setServices(

                    Object.fromEntries(

                        PARTNER_FEATURES.map(
                            ({ key }) => [
                                key,
                                data.services?.[key] === true,
                            ]
                        )

                    )

                );

            } catch (error) {

                if (active) {

                    setError(
                        error.message ||
                        "Не вдалося завантажити налаштування."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadSettings();

        return () => {
            active = false;
        };

    }, [partnerId]);


    // =====================================
    // КЕРУВАННЯ ПОСЛУГАМИ
    // =====================================

    const handleServiceChange = (key, value) => {

        setServices((previous) => ({

            ...previous,

            [key]: value,

        }));

    };


    const enabledCount =
        PARTNER_FEATURES.filter(
            (item) => services[item.key] === true
        ).length;


    // =====================================
    // ЗАКРИТТЯ МОДАЛКИ
    // =====================================

    const handleClose = () => {

        if (submittingRef.current) return;

        onClose();

    };


    // =====================================
    // ЗБЕРЕЖЕННЯ НАЛАШТУВАНЬ
    // =====================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (
            loading ||
            submittingRef.current ||
            !initialData
        ) {
            return;
        }

        if (
            !PARTNER_PAYMENT_TYPES.some(
                (item) => item.value === paymentType
            )
        ) {

            setError(
                "Некоректні умови співпраці."
            );

            return;

        }

        submittingRef.current = true;

        setSubmitting(true);
        setError("");

        const selectedServices =
            Object.fromEntries(

                PARTNER_FEATURES.map(
                    ({ key }) => [
                        key,
                        services[key] === true,
                    ]
                )

            );

        try {

            const partnerRef = doc(
                db,
                "partners",
                partnerId
            );

            await runTransaction(
                db,
                async (transaction) => {

                    const currentSnapshot =
                        await transaction.get(
                            partnerRef
                        );

                    if (!currentSnapshot.exists()) {

                        throw new Error(
                            "Партнера не знайдено."
                        );

                    }

                    const currentPartner =
                        currentSnapshot.data();

                    if (
                        currentPartner.partnershipOperation
                    ) {

                        throw new Error(
                            "Зараз виконується інша операція з партнерством."
                        );

                    }


                    // Перевіряємо, чи не змінилися
                    // налаштування в іншому вікні

                    const settingsChanged =

                        currentPartner.partnership?.paymentType !==
                        initialData.partnership?.paymentType

                        ||

                        PARTNER_FEATURES.some(
                            ({ key }) =>

                                (
                                    currentPartner.services?.[key] === true
                                ) !== (
                                    initialData.services?.[key] === true
                                )

                        );


                    if (settingsChanged) {

                        throw new Error(
                            "Налаштування вже змінилися. Закрийте та відкрийте вікно повторно."
                        );

                    }


                    // Оновлюємо лише необхідні поля

                    transaction.update(
                        partnerRef,
                        {
                            "services.analytics":
                                selectedServices.analytics,

                            "services.recommendations":
                                selectedServices.recommendations,

                            "services.administration":
                                selectedServices.administration,

                            "partnership.paymentType":
                                paymentType,

                            updatedAt:
                                serverTimestamp(),
                        }
                    );

                }
            );

        } catch (error) {

            console.error(
                "Помилка збереження налаштувань:",
                error
            );

            setError(
                error.message ||
                "Не вдалося зберегти налаштування."
            );

            submittingRef.current = false;

            setSubmitting(false);

            return;

        }


        // Передаємо результат батьківському компоненту.
        // Він оновить таблицю та закриє модалку.

        onSaved({
            services: selectedServices,
            paymentType,
        });

    };


    // =====================================
    // ІНТЕРФЕЙС
    // =====================================

    return createPortal(

        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {

                event.preventDefault();

                handleClose();

            }}
            onClick={(event) => {

                if (
                    event.target ===
                    event.currentTarget
                ) {
                    handleClose();
                }

            }}
            className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_24px)] max-w-xl overflow-hidden rounded-2xl border border-border bg-elevated p-0 shadow-elevated backdrop:bg-overlay/60 backdrop:backdrop-blur-sm"
        >

            <form
                onSubmit={handleSubmit}
                className="flex max-h-[92dvh] flex-col"
            >

                {/* ========================== */}
                {/* ЗАГОЛОВОК */}
                {/* ========================== */}

                <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-4 sm:px-5">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">

                        <Settings
                            size={22}
                            strokeWidth={1.8}
                        />

                    </div>


                    <div className="min-w-0 flex-1">

                        <h2
                            id={titleId}
                            className="text-base font-semibold text-primary"
                        >

                            Налаштування партнерства

                        </h2>

                        <p className="mt-0.5 truncate text-xs text-tertiary">

                            {partner.businessName}

                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={submitting}
                        aria-label="Закрити"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-tertiary transition hover:bg-hover hover:text-secondary disabled:opacity-40"
                    >

                        <X size={19} />

                    </button>

                </div>


                {/* ========================== */}
                {/* КОНТЕНТ */}
                {/* ========================== */}

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain managed-listing-scroll p-4 sm:p-5">

                    {loading ? (

                        <div className="flex flex-col items-center justify-center gap-3 py-16">

                            <LoaderCircle
                                size={30}
                                className="animate-spin text-accent"
                            />

                            <p className="text-sm text-tertiary">

                                Завантаження налаштувань...

                            </p>

                        </div>

                    ) : initialData ? (

                        <>

                            {/* УМОВИ СПІВПРАЦІ */}

                            <fieldset
                                disabled={submitting}
                                className="min-w-0"
                            >

                                <legend className="mb-3 text-sm font-medium text-secondary">

                                    Умови співпраці

                                </legend>


                                <div className="grid grid-cols-3 gap-2">

                                    {PARTNER_PAYMENT_TYPES.map(
                                        (item) => {

                                            const Icon =
                                                PAYMENT_ICONS[item.value];

                                            const selected =
                                                paymentType === item.value;

                                            return (

                                                <label
                                                    key={item.value}
                                                    className="relative cursor-pointer"
                                                >

                                                    <input
                                                        type="radio"
                                                        name="paymentType"
                                                        value={item.value}
                                                        checked={selected}
                                                        onChange={() =>
                                                            setPaymentType(
                                                                item.value
                                                            )
                                                        }
                                                        className="peer sr-only"
                                                    />


                                                    <div className={`flex h-full min-h-[82px] flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30 peer-disabled:cursor-not-allowed peer-disabled:opacity-60
                                                        ${selected
                                                            ? "border-accent bg-accent-soft text-accent"
                                                            : "border-border bg-muted/70 text-tertiary hover:border-accent-border hover:bg-accent-soft/40"
                                                        }`}
                                                    >

                                                        <Icon
                                                            size={22}
                                                            strokeWidth={1.7}
                                                        />

                                                        <span className="text-center text-[11px] font-medium sm:text-xs">

                                                            {item.label}

                                                        </span>

                                                    </div>


                                                    {selected && (

                                                        <div className="absolute right-2 top-2 text-accent">

                                                            <Check
                                                                size={13}
                                                                strokeWidth={2.3}
                                                            />

                                                        </div>

                                                    )}

                                                </label>

                                            );

                                        }
                                    )}

                                </div>

                            </fieldset>


                            {/* ДОДАТКОВІ ПОСЛУГИ */}

                            <section className="space-y-3">

                                <div className="flex items-center justify-between gap-2">

                                    <h3 className="text-sm font-medium text-secondary">

                                        Додаткові послуги

                                    </h3>

                                    <span className="text-[11px] tabular-nums text-tertiary">

                                        {enabledCount} з {PARTNER_FEATURES.length} підключено

                                    </span>

                                </div>


                                <div className="space-y-2">

                                    {PARTNER_FEATURES.map(
                                        (item) => (

                                            <ServiceSwitch
                                                key={item.key}
                                                item={item}
                                                enabled={
                                                    services[item.key] === true
                                                }
                                                disabled={submitting}
                                                onChange={(value) =>
                                                    handleServiceChange(
                                                        item.key,
                                                        value
                                                    )
                                                }
                                            />

                                        )
                                    )}

                                </div>

                            </section>


                            {/* ІНФОРМАЦІЙНИЙ БЛОК */}

                            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted p-3">

                                <Info
                                    size={17}
                                    strokeWidth={1.8}
                                    className="mt-0.5 shrink-0 text-tertiary"
                                />

                                <p className="text-xs leading-5 text-tertiary">

                                    Підключені послуги стануть
                                    доступними після оновлення
                                    партнерського кабінету.

                                </p>

                            </div>

                        </>

                    ) : null}


                    {/* ПОМИЛКА */}

                    {error && (

                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-soft p-3"
                        >

                            <AlertCircle
                                size={18}
                                strokeWidth={1.8}
                                className="mt-0.5 shrink-0 text-danger"
                            />

                            <p className="text-xs leading-5 text-danger">

                                {error}

                            </p>

                        </div>

                    )}

                </div>


                {/* ========================== */}
                {/* НИЖНЯ ПАНЕЛЬ */}
                {/* ========================== */}

                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-muted px-4 py-3 sm:px-5">

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={submitting}
                        className="rounded-lg border border-border bg-surface px-4 py-2.5 text-xs font-medium text-secondary transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        Скасувати

                    </button>


                    <button
                        type="submit"
                        disabled={
                            loading ||
                            submitting ||
                            !initialData
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-xs font-medium text-on-brand transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        {submitting ? (

                            <LoaderCircle
                                size={16}
                                className="animate-spin"
                            />

                        ) : (

                            <Check
                                size={16}
                                strokeWidth={2}
                            />

                        )}

                        {submitting
                            ? "Збереження..."
                            : "Зберегти зміни"
                        }

                    </button>

                </div>

            </form>

        </dialog>,

        document.body

    );
};

export default AdminPartnerSettingsModal;