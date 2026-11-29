import { useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowLeft } from "lucide-react";

import ProductCreateForm from "./ProductCreateForm";

export default function AdminProductEditForm({
    listing,
}) {
    const navigate = useNavigate();

    return (
        <div className="space-y-4">

            <button
                type="button"
                onClick={() =>
                    navigate("/dashboard/listings")
                }
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
            >
                <ArrowLeft size={18} />

                До списку оголошень
            </button>

            <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">

                <ShieldCheck
                    size={24}
                    className="shrink-0 text-blue-600"
                />

                <div>

                    <p className="text-sm font-bold text-blue-800">
                        Адміністративне редагування
                    </p>

                    <p className="mt-1 text-xs leading-5 text-blue-700">
                        Зміни зберігаються без повторної
                        модерації. Статус та термін
                        публікації залишаються незмінними.
                    </p>

                    <p className="mt-2 text-xs font-semibold text-slate-600">
                        Власник: {listing.authorName || "Не вказано"}
                    </p>

                </div>

            </div>

            <ProductCreateForm
                key={listing.id}
                initialListing={listing}
                adminMode={true}
                onSaved={() =>
                    navigate(
                        "/dashboard/listings",
                        { replace: true }
                    )
                }
            />

        </div>
    );
}