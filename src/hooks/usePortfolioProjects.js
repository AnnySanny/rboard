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

import { auth, db } from "../firebase";

import {
    PROJECT_LIMITS,
    normalizeProjectUrl,
} from "../utils/portfolio/portfolioProjectsConfig";

import {
    uploadPortfolioProjectImage,
} from "../utils/portfolio/portfolioProjectsStorage";

import {
    showPortfolioServicesToast as showToast,
} from "../utils/portfolio/portfolioServicesStorage";


export default function usePortfolioProjects(
    profileUid,
    isOwner
) {

    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [reloadVersion, setReloadVersion] = useState(0);

    const busyRef = useRef(false);

    // Повторне збереження після помилки не завантажує
    // той самий файл до Cloudinary ще раз.

    const uploadedFilesRef = useRef(new WeakMap());


    // Завантаження проєктів

    useEffect(() => {

        if (!profileUid) {
            setProjects([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setLoadError("");

        const reference = collection(
            db,
            "publicProfiles",
            profileUid,
            "portfolioProjects"
        );

        const projectsQuery = query(
            reference,
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(

            projectsQuery,

            (snapshot) => {

                setProjects(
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
                    "Помилка завантаження проєктів:",
                    error
                );

                setProjects([]);
                setLoading(false);

                setLoadError(
                    "Не вдалося завантажити проєкти."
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


    // Створення та оновлення проєкту

    const saveProject = async (project) => {

        if (!canManage() || busyRef.current) {
            return false;
        }

        const name = project.name.trim();

        const url = normalizeProjectUrl(project.url);

        const description = project.description.trim();

        if (!name || name.length > PROJECT_LIMITS.name) {

            showToast(
                "warning",
                "Вкажіть коректну назву проєкту"
            );

            return false;

        }

        if (!url || url.length > PROJECT_LIMITS.url) {

            showToast(
                "warning",
                "Вкажіть коректне посилання"
            );

            return false;

        }

        if (description.length > PROJECT_LIMITS.description) {

            showToast(
                "warning",
                "Опис проєкту занадто довгий"
            );

            return false;

        }

        busyRef.current = true;
        setSaving(true);

        try {

            let imageUrl = project.imageUrl || "";

            let imagePublicId = project.imagePublicId || "";


            // Завантаження нового фото

            if (project.imageFile) {

                let uploaded = uploadedFilesRef.current.get(
                    project.imageFile
                );

                if (!uploaded) {

                    uploaded = await uploadPortfolioProjectImage(
                        project.imageFile
                    );

                    uploadedFilesRef.current.set(
                        project.imageFile,
                        uploaded
                    );

                }

                imageUrl = uploaded.imageUrl;
                imagePublicId = uploaded.imagePublicId;

            }

            if (!canManage()) {
                throw new Error("Сесія користувача змінилася");
            }


            // У Firestore записуємо тільки необхідні поля

            const data = {
                name,
                url,
                description,
                imageUrl,
                imagePublicId,
                updatedAt: serverTimestamp(),
            };


            if (project.id) {

                await updateDoc(
                    doc(
                        db,
                        "publicProfiles",
                        profileUid,
                        "portfolioProjects",
                        project.id
                    ),
                    data
                );

            } else {

                await addDoc(

                    collection(
                        db,
                        "publicProfiles",
                        profileUid,
                        "portfolioProjects"
                    ),

                    {
                        ...data,
                        createdAt: serverTimestamp(),
                    }

                );

            }

            if (project.imageFile) {

                uploadedFilesRef.current.delete(
                    project.imageFile
                );

            }

            showToast(
                "success",
                project.id
                    ? "Проєкт оновлено"
                    : "Проєкт додано"
            );

            return true;

        } catch (error) {

            console.error(
                "Помилка збереження проєкту:",
                error
            );

            showToast(
                "error",
                "Не вдалося зберегти проєкт"
            );

            return false;

        } finally {

            busyRef.current = false;
            setSaving(false);

        }

    };


    // Видалення проєкту

    const removeProject = async (projectId) => {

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
                    "portfolioProjects",
                    projectId
                )
            );

            showToast("success", "Проєкт видалено");

            return true;

        } catch (error) {

            console.error(
                "Помилка видалення проєкту:",
                error
            );

            showToast(
                "error",
                "Не вдалося видалити проєкт"
            );

            return false;

        } finally {

            busyRef.current = false;
            setSaving(false);

        }

    };


    return {
        projects,
        loading,
        saving,
        loadError,

        saveProject,
        removeProject,

        reload: () =>
            setReloadVersion((previous) => previous + 1),
    };

}