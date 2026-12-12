
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useCurrentUser } from "../../../context/CurrentUserContext";
import { doc, getDoc } from "firebase/firestore";
import { PencilLine } from "lucide-react";

import { auth, db } from "../../../firebase";
import Navbar from "../../../components/layout/Navbar";
import Footer from "../../../components/layout/Footer";
import RealEstateEditForm from "../../../components/partners/realEstate/forms/RealEstateEditForm";

export default function EditRealEstateListing() {
    const { listingId } = useParams();

    const {
        currentUser,
        status,
    } = useCurrentUser();

    const uid = currentUser?.uid || null;

    return (
        <EditRealEstateListingContent
            key={`${uid || "guest"}:${listingId}`}
            listingId={listingId}
            uid={uid}
            authStatus={status}
        />
    );
}

function EditRealEstateListingContent({
    listingId,
    uid,
    authStatus,
}) {

    const [listing, setListing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (authStatus === "loading") {
            setLoading(true);
            return;
        }

        if (
            authStatus !== "ready" ||
            !uid
        ) {
            setListing(null);
            setError("Необхідна авторизація.");
            setLoading(false);
            return;
        }

        let active = true;

        const loadListing = async () => {
            setLoading(true);
            setError("");
            setListing(null);

            try {
                const snapshot = await getDoc(
                    doc(db, "listings", listingId)
                );

                if (!active) return;

                if (auth.currentUser?.uid !== uid) {
                    throw new Error(
                        "Сесія користувача змінилася."
                    );
                }

                if (!snapshot.exists()) {
                    throw new Error(
                        "Оголошення не знайдено."
                    );
                }

                const data = snapshot.data();

                if (
                    data.listingKind !== "partner" ||
                    data.partnerType !== "real_estate"
                ) {
                    throw new Error(
                        "Це не партнерське оголошення нерухомості."
                    );
                }

                if (
                    data.author?.uid !== uid ||
                    data.partnerUid !== uid
                ) {
                    throw new Error(
                        "Ви не можете редагувати це оголошення."
                    );
                }

                setListing({
                    ...data,
                    id: snapshot.id,
                });

            } catch (error) {
                if (!active) return;

                console.error(
                    "Помилка завантаження оголошення:",
                    error
                );

                setError(
                    error.message ||
                    "Не вдалося завантажити оголошення."
                );

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        void loadListing();

        return () => {
            active = false;
        };

    }, [listingId, uid, authStatus]);

    return (
        <div className="flex min-h-screen flex-col bg-[#f5f8ff] dark:bg-page">
            <Navbar />

            <main className="flex-1">
                <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">

                    {/* Заголовок */}
                    <div className="mb-8 flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand shadow-lg shadow-brand/15">
                            <PencilLine
                                size={27}
                                strokeWidth={1.8}
                            />
                        </div>

                        <div>
                            <h1 className="text-2xl font-black text-primary sm:text-3xl">
                                Редагувати нерухомість
                            </h1>

                            <p className="mt-1 text-sm text-tertiary">
                                Редагування партнерського оголошення RBoard
                            </p>
                        </div>
                    </div>

                    {/* Завантаження */}
                    {loading && (
                        <div className="flex items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-10">
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />

                            <span className="text-sm text-tertiary">
                                Завантаження оголошення...
                            </span>
                        </div>
                    )}

                    {/* Помилка */}
                    {!loading && error && (
                        <div className="rounded-2xl border border-danger-border bg-danger-soft p-6 text-center">
                            <p className="font-semibold text-danger">
                                {error}
                            </p>
                        </div>
                    )}

                    {/* Форма редагування */}
                    {!loading && !error && listing && (
                        <RealEstateEditForm
                            listing={listing}
                        />
                    )}

                </div>
            </main>

            <Footer />
        </div>
    );
}
