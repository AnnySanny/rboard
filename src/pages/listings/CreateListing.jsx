import { useNavigate, Link } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import CreateListingForm from "../../components/listings/forms/CreateListingForm";
const CreateListing = () => {
    const navigate = useNavigate();

    const handleSuccess = () => {
        navigate("/");
    };

    return (
        <div className="min-h-screen bg-page">
            <Navbar />

            <main className="px-4 py-8 sm:px-6 sm:py-12">
                <div className="mx-auto max-w-3xl">
                    <div className="mb-7">
                        <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
                            Нове оголошення
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-3">
                            <h1 className="min-w-0 text-3xl font-black tracking-tight text-primary sm:text-4xl">
                                Додати оголошення
                            </h1>

                        </div>

                        <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base">
                            Заповніть інформацію про оголошення. Після надсилання воно
                            потрапить на перевірку адміністратору. Якщо виникли проблеми,{" "}
                            <Link
                                to="/help"
                                className="font-semibold text-accent transition hover:text-brand-hover dark:hover:text-blue-300 hover:underline"
                            >
                                перегляньте розділ допомоги
                            </Link>
                            .
                        </p>
                    </div>

                    <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">
                        <CreateListingForm
                            onSuccess={handleSuccess}
                        />
                    </div>
                </div>
            </main>
            <Footer />
        </div>

    );
};

export default CreateListing;