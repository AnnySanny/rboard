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
    web_development: "/user/profile",
};
const PARTNERSHIP_STATUSES = {
    active: {
        label: "Активне партнерство",
        className: "border-success-border bg-success-soft text-success dark:border-success/30 dark:bg-success/10 dark:shadow-[0_0_10px_rgba(74,222,128,0.12)]",
        dotClassName: "bg-emerald-500 dark:bg-success",
    },
    paused: {
        label: "Партнерство призупинено",
        className: "border-warning-border bg-warning-soft text-warning dark:border-warning/30 dark:bg-warning/10 dark:shadow-[0_0_10px_rgba(251,191,36,0.12)]",
        dotClassName: "bg-amber-500 dark:bg-warning",
    },
    terminated: {
        label: "Партнерство припинено",
        className: "border-danger-border bg-danger-soft text-danger dark:border-danger/30 dark:bg-danger/10 dark:shadow-[0_0_10px_rgba(248,113,113,0.12)]",
        dotClassName: "bg-red-500 dark:bg-danger",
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

        <div className="flex min-h-screen flex-col bg-page">

            <Navbar />

            <main className="min-w-0 flex-1">

                <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">

                    <div className="min-w-0 space-y-6">

                        {/* ВСТУПНИЙ БЛОК */}

                        <section className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">

                            <div className="flex flex-wrap items-center justify-between gap-3">

                                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-accent">

                                    <Handshake
                                        size={18}
                                        strokeWidth={1.8}
                                    />

                                    Партнерство RBoard

                                </div>

                                {servicesLoading ? (

                                    <div className="h-7 w-40 animate-pulse rounded-full bg-hover" />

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

                                    <span className="rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-tertiary">
                                        Статус недоступний
                                    </span>

                                )}

                            </div>

                            <h1 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-4xl">

                                Партнерський кабінет

                            </h1>

                            <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base sm:leading-7">

                                Керуйте своїми партнерськими оголошеннями
                                та використовуйте додаткові можливості
                                для розвитку вашого бізнесу на RBoard.

                            </p>

                        </section>


                        {/* СТВОРЕННЯ ОГОЛОШЕНЬ ТА ПОРТФОЛІО */}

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

                                <h2 className="text-lg font-semibold text-primary sm:text-xl">

                                    Додаткові можливості

                                </h2>

                                <p className="mt-1 text-sm leading-6 text-tertiary">

                                    Персональні інструменти та послуги
                                    для розвитку вашого бізнесу.

                                </p>

                            </div>

                            {servicesLoading ? (

                                <div className="space-y-3">

                                    {[1, 2, 3].map((item) => (

                                        <div
                                            key={item}
                                            className="h-24 animate-pulse rounded-2xl border border-border bg-surface"
                                        />

                                    ))}

                                </div>

                            ) : servicesError ? (

                                <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-5 text-center text-sm text-tertiary">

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