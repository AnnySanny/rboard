import { useNavigate } from "react-router-dom";
import { Handshake } from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";

import PartnerCreateListingButton from "../../components/partners/PartnerCreateListingButton";
import { useEffect, useState } from "react";

import {
    doc,
    getDocFromServer,
} from "firebase/firestore";

import { db } from "../../firebase";
import { useCurrentUser } from "../../context/CurrentUserContext";

import PartnerAnalytics from "../../components/partners/services/PartnerAnalytics";

import PartnerRecommendations from "../../components/partners/services/PartnerRecommendations";

import PartnerAdministration from "../../components/partners/services/PartnerAdministration";
const PARTNER_CREATE_PATHS = {
    real_estate: "/user/partner/create/real-estate",
    retail: "/user/partner/create/retail",
};
const PARTNERSHIP_STATUSES = {
    active: {
        label: "Активне партнерство",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
        dotClassName: "bg-emerald-500",
    },
    paused: {
        label: "Партнерство призупинено",
        className: "border-amber-200 bg-amber-50 text-amber-700",
        dotClassName: "bg-amber-500",
    },
    terminated: {
        label: "Партнерство припинено",
        className: "border-red-200 bg-red-50 text-red-700",
        dotClassName: "bg-red-500",
    },
};
export default function PartnerDashboard({ partnerType }) {

    const navigate = useNavigate();

    const createPath = PARTNER_CREATE_PATHS[partnerType];
    const [services, setServices] = useState({});
    const [partnershipStatus, setPartnershipStatus] =
        useState(null);

    const partnershipStatusConfig =
        PARTNERSHIP_STATUSES[partnershipStatus];
    const [servicesLoading, setServicesLoading] =
        useState(true);

    const [servicesError, setServicesError] =
        useState("");

    const { currentUser } = useCurrentUser();

    const uid = currentUser?.uid;

    useEffect(() => {

        let active = true;

        const loadServices = async () => {

            setServicesLoading(true);
            setServicesError("");
            setServices({});
            setPartnershipStatus(null);

            try {

                if (!uid) {
                    throw new Error("Користувач не авторизований.");
                }

                const snapshot = await getDocFromServer(
                    doc(db, "partners", uid)
                );

                if (!active) return;

                const data = snapshot.data();
                if (data && data.partnerType === partnerType) {
                    setPartnershipStatus(
                        data.partnershipStatus ||
                        (data.active === true ? "active" : "terminated")
                    );
                }
                if (
                    !data ||
                    data.active !== true ||
                    data.partnerType !== partnerType
                ) {
                    throw new Error(
                        "Партнерський доступ недоступний."
                    );
                }

                setServices(data.services || {});

            } catch (error) {

                console.error(
                    "Помилка завантаження партнерських послуг:",
                    error
                );

                if (active) {
                    setServicesError(
                        "Не вдалося завантажити доступні послуги."
                    );
                }

            } finally {

                if (active) {
                    setServicesLoading(false);
                }

            }
        };

        loadServices();

        return () => {
            active = false;
        };

    }, [uid, partnerType]);
    return (

        <div className="flex min-h-screen flex-col bg-slate-100">

            <Navbar />

            <main className="min-w-0 flex-1">

                <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">

                    <div className="min-w-0 space-y-6">

                        {/* ВСТУПНИЙ БЛОК */}

                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-blue-600">

                                    <Handshake
                                        size={18}
                                        strokeWidth={1.8}
                                    />

                                    Партнерство RBoard

                                </div>

                                {servicesLoading ? (

                                    <div className="h-7 w-40 animate-pulse rounded-full bg-slate-100" />

                                ) : partnershipStatusConfig ? (

                                    <span
                                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${partnershipStatusConfig.className}`}
                                    >

                                        <span
                                            className={`h-2 w-2 shrink-0 rounded-full ${partnershipStatusConfig.dotClassName}`}
                                        />

                                        {partnershipStatusConfig.label}

                                    </span>

                                ) : (

                                    <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500">
                                        Статус недоступний
                                    </span>

                                )}

                            </div>

                            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">

                                Партнерський кабінет

                            </h1>

                            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">

                                Керуйте своїми партнерськими оголошеннями
                                та використовуйте додаткові можливості
                                для розвитку вашого бізнесу на RBoard.

                            </p>

                        </section>


                        {/* СТВОРЕННЯ ОГОЛОШЕННЯ */}

                        <div className="mx-auto w-fit max-w-full">

                            <PartnerCreateListingButton
                                partnerType={partnerType}
                                onCreate={
                                    createPath
                                        ? () => navigate(createPath)
                                        : undefined
                                }
                            />

                        </div>
                        {/* ДОДАТКОВІ ПАРТНЕРСЬКІ ПОСЛУГИ */}

                        <section className="space-y-3">

                            <div className="mb-4">

                                <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">

                                    Додаткові можливості

                                </h2>

                                <p className="mt-1 text-sm leading-6 text-slate-500">

                                    Персональні інструменти та послуги
                                    для розвитку вашого бізнесу.

                                </p>

                            </div>

                            {servicesLoading ? (

                                <div className="space-y-3">

                                    {[1, 2, 3].map((item) => (

                                        <div
                                            key={item}
                                            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
                                        />

                                    ))}

                                </div>

                            ) : servicesError ? (

                                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-500">

                                    {servicesError}

                                </div>

                            ) : (

                                <>

                                    <PartnerAnalytics
                                        hasAccess={services.analytics === true}
                                    />

                                    <PartnerRecommendations
                                        hasAccess={services.recommendations === true}
                                    />

                                    <PartnerAdministration
                                        hasAccess={services.administration === true}
                                    />

                                </>

                            )}

                        </section>

                    </div>

                </div>

            </main>

            <Footer />

        </div>

    );
}