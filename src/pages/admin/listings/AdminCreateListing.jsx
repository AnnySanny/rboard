import { useNavigate } from "react-router-dom";

import AdminCreateListingForm from "../../../components/admin/listings/forms/AdminCreateListingForm";

const AdminCreateListing = () => {
    const navigate = useNavigate();

    return (
        <section>
            <div className="mb-7">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
                    Панель адміністратора
                </p>

                <h1 className="mt-2 text-3xl font-black tracking-tight text-primary sm:text-4xl">
                    Додати оголошення
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base">
                    Створіть нове оголошення.
                    Воно буде опубліковане
                    одразу без додаткової
                    модерації.
                </p>
            </div>

            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">
                <AdminCreateListingForm
                    onSuccess={() =>
                        navigate(
                            "/dashboard/listings"
                        )
                    }
                />
            </div>
        </section>
    );
};

export default AdminCreateListing;