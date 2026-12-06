import { useEffect, useState } from "react";

import {
    ArrowLeft,
    Pencil,
    LoaderCircle,
    AlertCircle,
} from "lucide-react";
import { useCurrentUser } from "../../../context/CurrentUserContext";
import {
    useParams,
    useNavigate,
} from "react-router-dom";

import {
    doc,
    getDocFromServer,
} from "firebase/firestore";

import { auth, db } from "../../../firebase";

import Navbar from "../../../components/layout/Navbar";
import Footer from "../../../components/layout/Footer";

import ProductCreateForm from "../../../components/partners/retail/forms/ProductCreateForm";

function EditProductListingContent({
    listingId,
    uid,
}) {
    const navigate = useNavigate();

    const [listing, setListing] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const loadListing = async () => {
            setLoading(true);
            setError("");

            try {
                const user = auth.currentUser;

                if (
                    !uid ||
                    !user ||
                    user.uid !== uid
                ) {
                    throw new Error(
                        "Необхідна авторизація."
                    );
                }

                if (!listingId) {
                    throw new Error(
                        "Не вказано товар."
                    );
                }

                const snapshot = await getDocFromServer(
                    doc(
                        db,
                        "listings",
                        listingId
                    )
                );

                if (!active) return;

                if (
                    auth.currentUser?.uid !== user.uid
                ) {
                    throw new Error(
                        "Сесія користувача змінилася."
                    );
                }

                if (!snapshot.exists()) {
                    throw new Error(
                        "Товар не знайдено або його було видалено."
                    );
                }

                const data = snapshot.data();

                if (
                    data.listingKind !== "partner" ||
                    data.partnerType !== "retail" ||
                    data.partnerUid !== user.uid ||
                    data.author?.uid !== user.uid ||
                    data.author?.isAuthenticated !== true
                ) {
                    throw new Error(
                        "Ви не маєте доступу до редагування цього товару."
                    );
                }

                setListing({
                    ...data,
                    id: snapshot.id,
                });

            } catch (error) {
                console.error(
                    "Помилка завантаження товару:",
                    error
                );

                if (active) {
                    setError(
                        error.message ||
                        "Не вдалося завантажити товар."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadListing();

        return () => {
            active = false;
        };
    }, [listingId, uid]);

    return (
        <div className="flex min-h-screen flex-col bg-[#f5f8ff]">

            <Navbar />

            <main className="flex-1">

                <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">

                    {/* Повернення */}

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/user/listings")
                        }
                        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-blue-600"
                    >
                        <ArrowLeft size={18} />

                        Мої оголошення
                    </button>

                    {/* Заголовок */}

                    <div className="mb-8 flex items-center gap-4">

                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/15">

                            <Pencil
                                size={25}
                                strokeWidth={1.8}
                            />

                        </div>

                        <div className="min-w-0">

                            <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">
                                Редагувати товар
                            </h1>

                            <p className="mt-1 break-words text-sm text-slate-500">
                                {listing?.title ||
                                    "Редагування партнерського оголошення RBoard"}
                            </p>

                        </div>

                    </div>

                    {/* Завантаження */}

                    {loading && (
                        <div className="flex items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">

                            <LoaderCircle
                                size={22}
                                className="animate-spin text-blue-600"
                            />

                            <span className="text-sm font-medium text-slate-500">
                                Завантаження товару...
                            </span>

                        </div>
                    )}

                    {/* Помилка */}

                    {!loading && error && (
                        <div className="rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">

                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">

                                <AlertCircle size={28} />

                            </div>

                            <h2 className="mt-4 text-lg font-black text-slate-900">
                                Не вдалося відкрити товар
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-slate-500">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/user/listings")
                                }
                                className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                            >
                                Повернутися до оголошень
                            </button>

                        </div>
                    )}

                    {/* Форма редагування */}

                    {!loading && !error && listing && (
                        <ProductCreateForm
                            key={listing.id}
                            initialListing={listing}
                            onSaved={() =>
                                navigate(
                                    "/user/listings",
                                    { replace: true }
                                )
                            }
                        />
                    )}

                </div>

            </main>

            <Footer />

        </div>
    );
}

export default function EditProductListing() {
    const { listingId } = useParams();

    const { currentUser } = useCurrentUser();

    const uid = currentUser?.uid || null;

    return (
        <EditProductListingContent
            key={`${uid || "guest"}:${listingId}`}
            listingId={listingId}
            uid={uid}
        />
    );
}