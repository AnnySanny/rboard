import AdminPartnerActions from "./AdminPartnerActions";

import {
    PartnerIdentity,
    PartnerStatus,
    PartnerDuration,
    PartnerFeaturesSummary,
} from "./AdminPartnersTable";

import {
    getPartnerPaymentLabel,
} from "../../../utils/partners/adminPartnerUtils";


const AdminPartnerMobileCard = ({
    partner,
    onDetails,
    onChangePartnership,
    onPausePartnership,
    onSettings,
    onDeletePartner,
}) => (

    <article className={`min-w-0 rounded-2xl border p-3 shadow-sm sm:p-4 ${partner.statusKey === "terminated"
            ? "border-red-200 bg-red-50/60"
            : partner.statusKey === "paused"
                ? "border-amber-200 bg-amber-50/50"
                : "border-slate-200 bg-white"
        }`}>

        {/* Партнер */}

        <PartnerIdentity partner={partner} />


        {/* Статус */}

        <div className="mt-3">

            <PartnerStatus partner={partner} />

        </div>


        {/* Співпраця */}

        <div className="mt-3 grid grid-cols-2 gap-2">

            <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 p-3">

                <p className="mb-1 text-[11px] text-slate-400">
                    Співпраця
                </p>

                <PartnerDuration
                    partner={partner}
                />

            </div>


            <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 p-3">

                <p className="mb-1 text-[11px] text-slate-400">
                    Умови
                </p>

                <p className="text-xs font-medium text-slate-700">

                    {getPartnerPaymentLabel(
                        partner
                    )}

                </p>

            </div>

        </div>


        {/* Можливості */}

        <div className="mt-3 flex items-center justify-between gap-3">

            <span className="text-xs text-slate-500">
                Можливості
            </span>

            <PartnerFeaturesSummary
                partner={partner}
            />

        </div>


        {/* Дії */}

        <div className="mt-3 border-t border-slate-100 pt-3">

            <AdminPartnerActions
                partner={partner}
                onDetails={onDetails}
                onChangePartnership={onChangePartnership}
                onPausePartnership={onPausePartnership}
                mobile
                onSettings={onSettings}
                onDeletePartner={onDeletePartner}
            />

        </div>

    </article>

);

export default AdminPartnerMobileCard;