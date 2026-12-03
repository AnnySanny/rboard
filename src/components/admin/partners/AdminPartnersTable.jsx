import { useState } from "react";
import { Link } from "react-router-dom";
import { Handshake } from "lucide-react";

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

        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-100 text-sm font-bold text-blue-700">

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
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-amber-100 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700"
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
                className="block max-w-full truncate text-sm font-semibold text-slate-900 transition hover:text-[#2861ed]"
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

            <p className="text-xs font-medium tabular-nums text-slate-700">

                {formatPartnerDate(
                    startedAt || partner.createdAt
                )}

            </p>

            <p className="text-[11px] text-slate-400">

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

export const PartnerFeaturesSummary = ({
    partner,
}) => {

    const features = getPartnerFeatures(partner);

    const known = features.filter(
        (item) => item.enabled !== null
    );

    const enabled = features.filter(
        (item) => item.enabled === true
    );

    return (

        <div className="space-y-1">

            <p className="text-xs font-medium text-slate-700">

                {known.length > 0
                    ? `${enabled.length} з ${known.length}`
                    : "Не налаштовано"}

            </p>

            {known.length > 0 && (

                <div className="h-1.5 w-full max-w-[100px] overflow-hidden rounded-full bg-slate-200">

                    <div
                        className="h-full rounded-full bg-blue-500"
                        style={{
                            width: `${(
                                enabled.length /
                                known.length
                            ) * 100}%`,
                        }}
                    />

                </div>

            )}

        </div>

    );
};


// Заголовок таблиці

const TableHeader = ({
    children,
    alignRight = false,
}) => (

    <th className={`px-4 py-4 text-[11px] font-semibold uppercase tracking-wide text-slate-400 ${alignRight ? "text-right" : "text-left"
        }`}>

        {children}

    </th>

);


// Основна таблиця

const AdminPartnersTable = ({
    partners,
    onDetails,
    onChangePartnership,
}) => (

    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm xl:block">

        <table className="w-full min-w-[940px] table-fixed">

            <colgroup>
                <col style={{ width: "25%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "19%" }} />
            </colgroup>

            <thead className="border-b border-slate-200 bg-slate-50">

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

            <tbody className="divide-y divide-slate-100">

                {partners.map((partner) => (

                    <tr
                        key={partner.id}
                        className={`transition ${partner.statusKey === "terminated"
                                ? "bg-red-50/50 hover:bg-red-50"
                                : partner.statusKey === "paused"
                                    ? "bg-amber-50/40 hover:bg-amber-50"
                                    : "hover:bg-slate-50/70"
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

                            <p className="text-xs text-slate-600">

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
                            />

                        </td>

                    </tr>

                ))}

            </tbody>

        </table>

    </div>

);

export default AdminPartnersTable;