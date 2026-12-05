import {
    useEffect,
    useRef,
    useId,
} from "react";

import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

import {
    Handshake,
    X,
    CheckCircle2,
    XCircle,
    CircleHelp,
    ExternalLink,
} from "lucide-react";

import {
    PartnerIdentity,
    PartnerStatus,
} from "./AdminPartnersTable";

import {
    formatPartnerDate,
    getPartnerDuration,
    getPartnerPaymentLabel,
    getPartnerFeatures,
} from "../../../utils/partners/adminPartnerUtils";


// Інформаційний блок

const DetailItem = ({
    label,
    value,
}) => (

    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3">

        <p className="text-[11px] text-slate-400">
            {label}
        </p>

        <p className="mt-1 break-words text-sm font-medium text-slate-700">

            {value ?? "Не вказано"}

        </p>

    </div>

);


// Основна модалка

const AdminPartnerDetailsModal = ({
    partner,
    onClose,
}) => {

    const dialogRef = useRef(null);

    const titleId = useId();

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


    const duration =
        getPartnerDuration(partner);

    const features =
        getPartnerFeatures(partner);

    return createPortal(

        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (
                    event.target ===
                    event.currentTarget
                ) {
                    onClose();
                }
            }}
            className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
        >

            <div className="flex max-h-[92dvh] flex-col">


                {/* Заголовок */}

                <div className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2861ed]">

                        <Handshake
                            size={21}
                            strokeWidth={1.8}
                        />

                    </div>


                    <div className="min-w-0 flex-1">

                        <h2
                            id={titleId}
                            className="text-base font-semibold text-slate-900"
                        >
                            Деталі партнерства
                        </h2>

                        <p className="truncate text-xs text-slate-500">
                            {partner.businessName}
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Закрити"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={19} />
                    </button>

                </div>


                {/* Контент */}

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">


                    {/* Партнер */}

                    <section className="flex flex-wrap items-center justify-between gap-3">

                        <div className="min-w-0 flex-1">

                            <PartnerIdentity
                                partner={partner}
                            />

                        </div>

                        <PartnerStatus
                            partner={partner}
                        />

                    </section>


                    {/* Основна інформація */}

                    <div className="grid grid-cols-2 gap-2">

                        <DetailItem
                            label="Спеціалізація"
                            value={partner.specializationLabel}
                        />

                        <DetailItem
                            label="Тип співпраці"
                            value={getPartnerPaymentLabel(
                                partner
                            )}
                        />

                        <DetailItem
                            label="Початок партнерства"
                            value={formatPartnerDate(
                                partner.partnership?.startedAt
                            )}
                        />

                        <DetailItem
                            label="Календарна тривалість"
                            value={
                                duration !== null
                                    ? `${duration} дн.`
                                    : "Немає даних"
                            }
                        />

                        <DetailItem
                            label="Створено запис"
                            value={formatPartnerDate(
                                partner.createdAt
                            )}
                        />

                        <DetailItem
                            label="Останнє оновлення"
                            value={formatPartnerDate(
                                partner.updatedAt
                            )}
                        />

                        <DetailItem
                            label="Дата призупинення"
                            value={formatPartnerDate(
                                partner.partnership?.pausedAt
                            )}
                        />

                        <DetailItem
                            label="Дата розриву"
                            value={formatPartnerDate(
                                partner.partnership?.terminatedAt
                            )}
                        />

                        <DetailItem
                            label="Дата відновлення"
                            value={formatPartnerDate(
                                partner.partnership?.restoredAt
                            )}
                        />

                        <DetailItem
                            label="Позначка публікації магазину"
                            value={
                                partner.published === true
                                    ? "Опубліковано"
                                    : partner.published === false
                                        ? "Не опубліковано"
                                        : "Не визначено"
                            }
                        />

                    </div>


                    {/* Можливості */}

                    <section className="rounded-xl border border-slate-200 p-3">

                        <h3 className="mb-2 text-sm font-semibold text-slate-800">
                            Можливості партнерства
                        </h3>

                        <div className="divide-y divide-slate-100">

                            {features.map((item) => (

                                <div
                                    key={item.key}
                                    className="flex items-center gap-2 py-2.5"
                                >

                                    {item.enabled === true ? (

                                        <CheckCircle2
                                            size={17}
                                            className="shrink-0 text-emerald-500"
                                        />

                                    ) : item.enabled === false ? (

                                        <XCircle
                                            size={17}
                                            className="shrink-0 text-red-400"
                                        />

                                    ) : (

                                        <CircleHelp
                                            size={17}
                                            className="shrink-0 text-slate-400"
                                        />

                                    )}

                                    <span className="min-w-0 flex-1 text-xs text-slate-600">

                                        {item.label}

                                    </span>

                                    <span className={`shrink-0 text-[11px] ${
                                        item.enabled === true
                                            ? "text-emerald-600"
                                            : "text-slate-400"
                                    }`}>

                                        {item.enabled === true
                                            ? "Доступно"
                                            : item.enabled === false
                                                ? "Вимкнено"
                                                : "Не задано"}

                                    </span>

                                </div>

                            ))}

                        </div>

                    </section>


                    {/* Опис бізнесу */}

                    {partner.description?.trim() && (

                        <section>

                            <h3 className="text-sm font-medium text-slate-800">
                                Опис бізнесу
                            </h3>

                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500">

                                {partner.description}

                            </p>

                        </section>

                    )}


                    {/* Сумісність зі старими даними */}

                    {partner.legacyInactive && (

                        <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-700">

                            Партнерство деактивовано за старою
                            логікою. Дані про повноцінний розрив
                            та збережені терміни оголошень
                            відсутні.

                        </p>

                    )}

                </div>


                {/* Нижня панель */}

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                    >
                        Закрити
                    </button>


                    <Link
                        to={`/dashboard/users/${encodeURIComponent(
                            partner.ownerUid
                        )}`}
                        onClick={onClose}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2861ed] px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                    >

                        <ExternalLink size={14} />

                        Переглянути профіль

                    </Link>

                </div>

            </div>

        </dialog>,

        document.body

    );
};

export default AdminPartnerDetailsModal;