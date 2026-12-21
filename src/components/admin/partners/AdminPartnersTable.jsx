import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Handshake,
    ChartNoAxesCombined,
    Lightbulb,
    ClipboardList,
} from "lucide-react";

import AdminPartnerActions from "./AdminPartnerActions";

import {
    PARTNER_STATUSES,
    formatPartnerDate,
    getPartnerDuration,
    getPartnerPaymentLabel,
    getPartnerFeatures,
} from "../../../utils/partners/adminPartnerUtils";


// Фото партнера

export const PartnerAvatar = ({ partner }) => {

    const [failedUrl, setFailedUrl] = useState(null);

    const name = partner.businessName || "";

    const initials =
        name.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("") || "P";

    const hasLogo =
        Boolean(partner.logoUrl) &&
        failedUrl !== partner.logoUrl;

    return (

        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft text-sm font-bold text-accent">

            {hasLogo ? (

                <img
                    src={partner.logoUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                    onError={() =>
                        setFailedUrl(partner.logoUrl)
                    }
                />

            ) : (

                initials

            )}

        </div>

    );
};


// Назва та спеціалізація

export const PartnerIdentity = ({ partner }) => (

    <div className="flex min-w-0 items-center gap-3">

        <PartnerAvatar partner={partner} />

        <div className="min-w-0 flex-1 space-y-1">

            <span
                title={partner.specializationLabel}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-warning-border bg-warning-soft px-2 py-1 text-[10px] font-medium text-warning"
            >
                <Handshake
                    size={12}
                    className="shrink-0"
                />

                <span className="truncate">
                    {partner.specializationLabel}
                </span>
            </span>

            <Link
                to={`/dashboard/users/${encodeURIComponent(
                    partner.ownerUid
                )}`}
                title={partner.businessName}
                className="block max-w-full truncate text-sm font-semibold text-primary transition hover:text-accent"
            >
                {partner.businessName}
            </Link>

        </div>

    </div>

);


// Статус партнерства

export const PartnerStatus = ({ partner }) => {

    const status =
        PARTNER_STATUSES[partner.statusKey] ||
        PARTNER_STATUSES.unknown;

    return (

        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${status.color}`}>

            <span className={`h-2 w-2 shrink-0 rounded-full ${status.dot}`} />

            {partner.statusLabel}

        </span>

    );
};


// Інформація про співпрацю

export const PartnerDuration = ({ partner }) => {

    const duration = getPartnerDuration(partner);

    const startedAt =
        partner.partnership?.startedAt;

    return (

        <div className="space-y-1">

            <p className="text-xs font-medium tabular-nums text-secondary">

                {formatPartnerDate(
                    startedAt || partner.createdAt
                )}

            </p>

            <p className="text-[11px] text-tertiary">

                {duration !== null
                    ? `${duration} дн. від початку`
                    : startedAt
                        ? "Початок співпраці"
                        : "Створено запис"}

            </p>

        </div>

    );
};


// Можливості партнера

const SERVICE_ICONS = {

    analytics: ChartNoAxesCombined,

    recommendations: Lightbulb,

    administration: ClipboardList,

};


export const PartnerFeaturesSummary = ({
    partner,
}) => {

    const features = getPartnerFeatures(partner);

    return (

        <div className="space-y-1.5">

            {features.map((item) => {

                const Icon =
                    SERVICE_ICONS[item.key];

                return (

                    <div
                        key={item.key}
                        title={
                            `${item.label}: ${item.enabled
                                ? "Підключено"
                                : "Не підключено"
                            }`
                        }
                        className={`flex items-center gap-1.5 ${item.enabled
                                ? "text-accent"
                                : "text-tertiary"
                            }`}
                    >

                        <Icon
                            size={13}
                            strokeWidth={1.8}
                            className="shrink-0"
                        />

                        <span className="truncate text-[11px]">

                            {item.shortLabel}

                        </span>

                        <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.enabled
                                    ? "bg-success"
                                    : "bg-border-strong"
                                }`}
                        />

                    </div>

                );

            })}

        </div>

    );

};


// Заголовок таблиці

const TableHeader = ({
    children,
    alignRight = false,
}) => (

    <th className={`px-4 py-4 text-[11px] font-semibold uppercase tracking-wide text-tertiary ${alignRight ? "text-right" : "text-left"
        }`}>

        {children}

    </th>

);


// Основна таблиця

const AdminPartnersTable = ({
    partners,
    onDetails,
    onChangePartnership,
    onPausePartnership,
    onSettings,
    onDeletePartner,
    onTogglePublicVisibility,
}) => (

    <div className="hidden overflow-x-auto managed-listing-scroll rounded-2xl border border-border bg-surface shadow-card xl:block">

        <table className="w-full min-w-[1200px] table-fixed">

            <colgroup>
                <col style={{ width: "23%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "23%" }} />
            </colgroup>
            <thead className="border-b border-border bg-muted">

                <tr>

                    <TableHeader>
                        Партнер
                    </TableHeader>

                    <TableHeader>
                        Співпраця
                    </TableHeader>

                    <TableHeader>
                        Умови
                    </TableHeader>

                    <TableHeader>
                        Можливості
                    </TableHeader>

                    <TableHeader>
                        Статус
                    </TableHeader>

                    <TableHeader alignRight>
                        Дії
                    </TableHeader>

                </tr>

            </thead>

            <tbody className="divide-y divide-border">

                {partners.map((partner) => (

                    <tr
                        key={partner.id}
                        className={`transition ${partner.statusKey === "terminated"
                            ? "bg-danger-soft/50 hover:bg-danger-soft"
                            : partner.statusKey === "paused"
                                ? "bg-warning-soft/40 hover:bg-warning-soft"
                                : "hover:bg-hover/70"
                            }`}
                    >

                        <td className="px-4 py-4">

                            <PartnerIdentity
                                partner={partner}
                            />

                        </td>


                        <td className="px-4 py-4">

                            <PartnerDuration
                                partner={partner}
                            />

                        </td>


                        <td className="px-4 py-4">

                            <p className="text-xs text-secondary">

                                {getPartnerPaymentLabel(
                                    partner
                                )}

                            </p>

                        </td>


                        <td className="px-4 py-4">

                            <PartnerFeaturesSummary
                                partner={partner}
                            />

                        </td>


                        <td className="px-4 py-4">

                            <PartnerStatus
                                partner={partner}
                            />

                        </td>


                        <td className="px-4 py-4">

                            <AdminPartnerActions
                                partner={partner}
                                onDetails={onDetails}
                                onChangePartnership={onChangePartnership}
                                onPausePartnership={onPausePartnership}
                                onSettings={onSettings}
                                onDeletePartner={onDeletePartner}
                                onTogglePublicVisibility={onTogglePublicVisibility}
                            />

                        </td>

                    </tr>

                ))}

            </tbody>

        </table>

    </div>

);

export default AdminPartnersTable;