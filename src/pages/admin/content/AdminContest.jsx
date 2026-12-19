import { useEffect, useState } from "react";
import { Save, LoaderCircle } from "lucide-react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import Swal from "sweetalert2";

import { db } from "../../../firebase";

const ideaRef = doc(db, "context", "contestIdeas");

const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCloseButton: true,
    timer: 3000,
    timerProgressBar: true,
    background: "rgb(var(--color-elevated))",
    color: "rgb(var(--color-primary))",
});

const AdminContest = () => {
    const [text, setText] = useState("");
    const [savedText, setSavedText] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        const loadIdeas = async () => {
            try {
                const snapshot = await getDoc(ideaRef);
                const value = snapshot.data()?.text ?? "";

                setText(value);
                setSavedText(value);
            } catch (error) {
                console.error(error);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        loadIdeas();
    }, []);

    const handleSave = async () => {
        if (saving || text === savedText) return;

        try {
            setSaving(true);

            await setDoc(ideaRef, {
                text,
            });

            setSavedText(text);

            Toast.fire({
                icon: "success",
                title: "Ідеї збережено",
            });
        } catch (error) {
            console.error(error);

            Toast.fire({
                icon: "error",
                title: "Не вдалося зберегти ідеї",
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <LoaderCircle
                    size={28}
                    className="animate-spin text-accent"
                />
            </div>
        );
    }

    if (error) {
        return (
            <p className="py-10 text-center text-danger">
                Не вдалося завантажити ідеї
            </p>
        );
    }

    return (
        <div className="w-full space-y-4">

            <h1 className="text-xl font-bold text-primary sm:text-2xl">
                Ідеї для конкурсу
            </h1>

            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={saving}
                placeholder="Запишіть свої ідеї для наступного конкурсу..."
                className="min-h-[60vh] w-full resize-y rounded-2xl
                    border border-border bg-surface p-4
                    text-base leading-7 text-primary
                    placeholder:text-tertiary
                    outline-none transition
                    focus:border-accent focus:ring-4
                    focus:ring-accent/10
                    disabled:opacity-70
                    sm:p-6"
            />

            {text !== savedText && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex w-full items-center justify-center
                            gap-2 rounded-xl bg-brand px-6 py-3
                            text-sm font-semibold text-white
                            transition hover:opacity-90
                            active:scale-95 disabled:opacity-60
                            sm:w-auto"
                    >
                        {saving ? (
                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                            />
                        ) : (
                            <Save size={18} />
                        )}

                        {saving ? "Збереження..." : "Зберегти"}
                    </button>
                </div>
            )}

        </div>
    );
};

export default AdminContest;