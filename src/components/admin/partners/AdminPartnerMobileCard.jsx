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
    onTogglePublicVisibility,
}) => (

    <article className={`min-w-0 rounded-2xl border p-3 shadow-card sm:p-4 ${partner.statusKey === "terminated"
            ? "border-danger-border bg-danger-soft/60"
            : partner.statusKey === "paused"
                ? "border-warning-border bg-warning-soft/50"
                : "border-border bg-surface"
        }`}>

        {/* Партнер */}

        <PartnerIdentity partner={partner} />


        {/* Статус */}

        <div className="mt-3">

            <PartnerStatus partner={partner} />

        </div>


        {/* Співпраця */}

        <div className="mt-3 grid grid-cols-2 gap-2">

            <div className="min-w-0 rounded-xl border border-border bg-muted/80 p-3">

                <p className="mb-1 text-[11px] text-tertiary">
                    Співпраця
                </p>

                <PartnerDuration
                    partner={partner}
                />

            </div>


            <div className="min-w-0 rounded-xl border border-border bg-muted/80 p-3">

                <p className="mb-1 text-[11px] text-tertiary">
                    Умови
                </p>

                <p className="text-xs font-medium text-secondary">

                    {getPartnerPaymentLabel(
                        partner
                    )}

                </p>

            </div>

        </div>


        {/* Можливості */}

        <div className="mt-3 flex items-center justify-between gap-3">

            <span className="text-xs text-tertiary">
                Можливості
            </span>

            <PartnerFeaturesSummary
                partner={partner}
            />

        </div>


        {/* Дії */}

        <div className="mt-3 border-t border-border pt-3">

            <AdminPartnerActions
                partner={partner}
                onDetails={onDetails}
                onChangePartnership={onChangePartnership}
                onPausePartnership={onPausePartnership}
                mobile
                onSettings={onSettings}
                onDeletePartner={onDeletePartner}
                onTogglePublicVisibility={onTogglePublicVisibility}
            />

        </div>

    </article>

);

export default AdminPartnerMobileCard;