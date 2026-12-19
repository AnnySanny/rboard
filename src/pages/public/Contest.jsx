import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";

const Contest = () => {
    return (
        <div className="flex min-h-screen flex-col bg-page">
            <Navbar />

            <main className="flex flex-1 items-center justify-center px-4 py-16">
                <h1 className="text-center text-2xl font-black tracking-tight text-primary sm:text-4xl">
                    Новий конкурс у процесі підготовки
                </h1>
            </main>

            <Footer />
        </div>
    );
};

export default Contest;