import { useNavigate } from "react-router-dom";
import { Handshake } from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";

import PartnerCreateListingButton from "../../components/partners/PartnerCreateListingButton";

const PARTNER_CREATE_PATHS = {
    real_estate: "/user/partner/create/real-estate",
    retail: "/user/partner/create/retail",
};

export default function PartnerDashboard({ partnerType }) {

    const navigate = useNavigate();

    const createPath = PARTNER_CREATE_PATHS[partnerType];

    return (

        <div className="flex min-h-screen flex-col bg-slate-100">

            <Navbar />

            <main className="min-w-0 flex-1">

                <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">

                    <div className="min-w-0 space-y-6">

                        {/* ВСТУПНИЙ БЛОК */}

                        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

                            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-blue-600">

                                <Handshake
                                    size={18}
                                    strokeWidth={1.8}
                                />

                                Партнерство RBoard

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

                        <PartnerCreateListingButton
                            partnerType={partnerType}
                            onCreate={
                                createPath
                                    ? () => navigate(createPath)
                                    : undefined
                            }
                        />


                    </div>

                </div>

            </main>

            <Footer />

        </div>

    );
}