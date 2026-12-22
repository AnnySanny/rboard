import { useEffect, useRef, useState } from "react";

import {
    collection,
    doc,
    query,
    orderBy,
    onSnapshot,
    addDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
} from "firebase/firestore";
import {
    uploadPortfolioProjectImage as uploadTestimonialImage,
} from "../utils/portfolio/portfolioProjectsStorage";
import { auth, db } from "../firebase";

import {
    TESTIMONIAL_LIMITS,
} from "../utils/portfolio/portfolioTestimonialsConfig";

import {
    normalizeProjectUrl,
} from "../utils/portfolio/portfolioProjectsConfig";

import {
    showPortfolioServicesToast as showToast,
} from "../utils/portfolio/portfolioServicesStorage";


export default function usePortfolioTestimonials(
    profileUid,
    isOwner
) {

    const [testimonials, setTestimonials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    const busyRef = useRef(false);
    const uploadedFilesRef = useRef(new WeakMap());

    // Завантаження відгуків

    useEffect(() => {

        if (!profileUid) {
            setTestimonials([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setLoadError("");

        const reference = collection(
            db,
            "publicProfiles",
            profileUid,
            "portfolioTestimonials"
        );

        const testimonialsQuery = query(
            reference,
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(

            testimonialsQuery,

            (snapshot) => {

                setTestimonials(
                    snapshot.docs.map((item) => ({
                        ...item.data(),
                        id: item.id,
                    }))
                );

                setLoading(false);
                setLoadError("");

            },

            (error) => {

                console.error(
                    "Помилка завантаження відгуків:",
                    error
                );

                setTestimonials([]);
                setLoading(false);

                setLoadError(
                    "Не вдалося завантажити відгуки."
                );

            }

        );

        return unsubscribe;

    }, [profileUid, reloadVersion]);


    // Перевірка власника

    const canManage = () =>
        Boolean(
            isOwner &&
            profileUid &&
            auth.currentUser?.uid === profileUid
        );


    // Збереження відгуку

    const saveTestimonial = async (testimonial) => {

        if (!canManage() || busyRef.current) {
            return false;
        }

        const name = testimonial.name.trim();

        const text = testimonial.text.trim();

        const projectId = testimonial.projectId;

        const projectName = testimonial.projectName.trim();

        const rawSocialUrl =
            testimonial.socialUrl.trim();

        const socialUrl = rawSocialUrl
            ? normalizeProjectUrl(rawSocialUrl)
            : "";


        if (!name || name.length > TESTIMONIAL_LIMITS.name) {

            showToast("warning", "Вкажіть ім'я клієнта");

            return false;

        }

        if (!text || text.length > TESTIMONIAL_LIMITS.text) {

            showToast("warning", "Вкажіть коректний текст відгуку");

            return false;

        }

        if (!projectId || !projectName) {

            showToast("warning", "Оберіть проєкт");

            return false;

        }

        if (
            rawSocialUrl &&
            (
                !socialUrl ||
                socialUrl.length > TESTIMONIAL_LIMITS.socialUrl
            )
        ) {

            showToast("warning", "Вкажіть коректне посилання");

            return false;

        }


        busyRef.current = true;
        setSaving(true);

        try {
            let imageUrl = testimonial.imageUrl || "";

            let imagePublicId = testimonial.imagePublicId || "";

            if (testimonial.imageFile) {

                let uploaded = uploadedFilesRef.current.get(
                    testimonial.imageFile
                );

                if (!uploaded) {

                    uploaded = await uploadTestimonialImage(
                        testimonial.imageFile
                    );

                    uploadedFilesRef.current.set(
                        testimonial.imageFile,
                        uploaded
                    );

                }

                imageUrl = uploaded.imageUrl;
                imagePublicId = uploaded.imagePublicId;

            }

            if (!canManage()) {
                throw new Error("Сесія користувача змінилася");
            }
            const data = {
                name,
                text,
                projectId,
                projectName,
                socialUrl,
                imageUrl,
                imagePublicId,
                updatedAt: serverTimestamp(),
            };

            if (testimonial.id) {

                await updateDoc(

                    doc(
                        db,
                        "publicProfiles",
                        profileUid,
                        "portfolioTestimonials",
                        testimonial.id
                    ),

                    data

                );

            } else {

                await addDoc(

                    collection(
                        db,
                        "publicProfiles",
                        profileUid,
                        "portfolioTestimonials"
                    ),

                    {
                        ...data,
                        createdAt: serverTimestamp(),
                    }

                );

            }
            if (testimonial.imageFile) {
                uploadedFilesRef.current.delete(testimonial.imageFile);
            }
            showToast(
                "success",
                testimonial.id
                    ? "Відгук оновлено"
                    : "Відгук додано"
            );

            return true;

        } catch (error) {

            console.error(
                "Помилка збереження відгуку:",
                error
            );

            showToast(
                "error",
                "Не вдалося зберегти відгук"
            );

            return false;

        } finally {

            busyRef.current = false;
            setSaving(false);

        }

    };


    // Видалення відгуку

    const removeTestimonial = async (testimonialId) => {

        if (!canManage() || busyRef.current) {
            return false;
        }

        busyRef.current = true;
        setSaving(true);

        try {

            await deleteDoc(
                doc(
                    db,
                    "publicProfiles",
                    profileUid,
                    "portfolioTestimonials",
                    testimonialId
                )
            );

            showToast("success", "Відгук видалено");

            return true;

        } catch (error) {

            console.error(
                "Помилка видалення відгуку:",
                error
            );

            showToast(
                "error",
                "Не вдалося видалити відгук"
            );

            return false;

        } finally {

            busyRef.current = false;
            setSaving(false);

        }

    };


    return {
        testimonials,
        loading,
        saving,
        loadError,

        saveTestimonial,
        removeTestimonial,

        reload: () =>
            setReloadVersion((previous) => previous + 1),
    };

}