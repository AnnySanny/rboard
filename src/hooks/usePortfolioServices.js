import {
    useState,
    useEffect,
    useLayoutEffect,
    useCallback,
    useRef,
} from "react";

import {
    doc,
    getDoc,
    getDocFromServer,
    runTransaction,
    serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";

import {
    createPortfolioServices,
} from "../utils/portfolio/portfolioServicesConfig";

import {
    normalizePortfolioServices,
    readPortfolioServicesDraft,
    writePortfolioServicesDraft,
    clearPortfolioServicesDraft,
    showPortfolioServicesToast,
} from "../utils/portfolio/portfolioServicesStorage";

const getRevision = (value) =>
    Number.isInteger(value) && value >= 0
        ? value
        : 0;

export default function usePortfolioServices(
    profileUid,
    isOwner
) {

    const [data, setData] = useState(
        createPortfolioServices
    );

    const [draft, setDraftState] = useState(null);

    const [revision, setRevision] = useState(null);
    const [baseRevision, setBaseRevision] = useState(null);

    const [restoredDraft, setRestoredDraft] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [loadError, setLoadError] = useState("");

    const [reloadVersion, setReloadVersion] =
        useState(0);

    const restoredRef = useRef(false);
    const savingRef = useRef(false);
    const cacheWarningRef = useRef(false);

    /* Відновлення локальної чернетки */

    useEffect(() => {

        if (
            !profileUid ||
            !isOwner ||
            restoredRef.current
        ) {
            return;
        }

        restoredRef.current = true;

        const cached = readPortfolioServicesDraft(
            profileUid
        );

        if (!cached) return;

        setDraftState(cached.data);
        setBaseRevision(cached.baseRevision);
        setRestoredDraft(cached.data);

        showPortfolioServicesToast(
            "info",
            "Незбережені зміни відновлено"
        );

    }, [profileUid, isOwner]);

    /* Автоматичне збереження чернетки */

    useLayoutEffect(() => {

        if (
            !profileUid ||
            !isOwner ||
            !draft ||
            baseRevision === null
        ) {
            return;
        }

        const success = writePortfolioServicesDraft(
            profileUid,
            draft,
            baseRevision
        );

        if (!success && !cacheWarningRef.current) {

            cacheWarningRef.current = true;

            showPortfolioServicesToast(
                "warning",
                "Чернетка не зберігається в браузері"
            );

        }

        if (success) {
            cacheWarningRef.current = false;
        }

    }, [profileUid, isOwner, draft, baseRevision]);

    /* Завантаження з Firestore */

    useEffect(() => {

        if (!profileUid) return;

        let active = true;

        const loadServices = async () => {

            setLoading(true);
            setLoadError("");

            try {

                const reference = doc(
                    db,
                    isOwner ? "users" : "publicProfiles",
                    profileUid,
                    "portfolioSettings",
                    "services"
                );

                const snapshot = isOwner
                    ? await getDocFromServer(reference)
                    : await getDoc(reference);

                if (!active) return;

                const savedData = snapshot.data();

                setData(
                    normalizePortfolioServices(savedData)
                );

                setRevision(
                    getRevision(savedData?.revision)
                );

            } catch (error) {

                console.error(
                    "Помилка завантаження послуг:",
                    error
                );

                if (!active) return;

                setLoadError(
                    "Не вдалося завантажити послуги."
                );

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadServices();

        return () => {
            active = false;
        };

    }, [profileUid, isOwner, reloadVersion]);

    /* Початок редагування */

    const beginDraft = () => {

        if (
            !isOwner ||
            loading ||
            loadError ||
            revision === null
        ) {
            return false;
        }

        setBaseRevision(revision);

        setDraftState({
            ...data,
            items: data.items.map((item) => ({
                ...item,
            })),
        });

        return true;

    };

    /* Зміна чернетки */

    const setDraft = useCallback((update) => {

        if (savingRef.current) return;

        setDraftState(update);

    }, []);

    /* Повторне завантаження */

    const reload = () => {

        setReloadVersion((previous) => previous + 1);

    };

    /* Відкидання чернетки */

    const discardDraft = () => {

        if (savingRef.current) return false;

        if (!clearPortfolioServicesDraft(profileUid)) {

            showPortfolioServicesToast(
                "error",
                "Не вдалося видалити локальну чернетку"
            );

            return false;

        }

        setDraftState(null);
        setBaseRevision(null);
        setRestoredDraft(null);

        showPortfolioServicesToast(
            "info",
            "Чернетку відкинуто"
        );

        return true;

    };

    /* Збереження послуг */

    const saveServices = async (
        newData,
        overwrite = false
    ) => {

        if (
            !profileUid ||
            !isOwner ||
            !draft ||
            savingRef.current
        ) {
            return false;
        }

        if (auth.currentUser?.uid !== profileUid) {

            showPortfolioServicesToast(
                "error",
                "Потрібно повторно увійти в акаунт"
            );

            return false;

        }

        const expectedRevision = overwrite
            ? revision
            : baseRevision;

        if (expectedRevision === null) {

            showPortfolioServicesToast(
                "warning",
                "Не вдалося перевірити версію послуг"
            );

            return false;

        }

        const cleanedData =
            normalizePortfolioServices(newData);

        cleanedData.title =
            cleanedData.title.trim() || "Послуги";

        cleanedData.items = cleanedData.items.map(
            (item) => ({
                ...item,
                name: item.name.trim(),
                description: item.description.trim(),
            })
        );

        if (
            cleanedData.items.some(
                (item) => !item.name
            )
        ) {

            showPortfolioServicesToast(
                "warning",
                "Заповніть назви всіх послуг"
            );

            return false;

        }

        savingRef.current = true;
        setSaving(true);

        try {

            const privateReference = doc(
                db,
                "users",
                profileUid,
                "portfolioSettings",
                "services"
            );

            const publicReference = doc(
                db,
                "publicProfiles",
                profileUid,
                "portfolioSettings",
                "services"
            );

            const nextRevision = await runTransaction(
                db,
                async (transaction) => {

                    const snapshot = await transaction.get(
                        privateReference
                    );

                    const currentData = snapshot.data();

                    const currentRevision = getRevision(
                        currentData?.revision
                    );

                    /* Захист від перезапису новішої версії */

                    if (currentRevision !== expectedRevision) {

                        const error = new Error(
                            "Дані послуг змінилися."
                        );

                        error.code = "portfolio/conflict";
                        error.latestRevision = currentRevision;

                        error.latestData =
                            normalizePortfolioServices(currentData);

                        throw error;

                    }

                    const newRevision =
                        currentRevision + 1;

                    /* Приватний документ */

                    transaction.set(
                        privateReference,
                        {
                            ...cleanedData,

                            revision: newRevision,
                            updatedAt: serverTimestamp(),
                        }
                    );

                    /* Публічний документ */

                    transaction.set(
                        publicReference,
                        {
                            title: cleanedData.title,
                            layout: cleanedData.layout,

                            items: cleanedData.items.filter(
                                (item) => item.visible
                            ),

                            revision: newRevision,
                            updatedAt: serverTimestamp(),
                        }
                    );

                    return newRevision;

                }
            );

            /* Оновлюємо стан після успішного запису */

            setData(cleanedData);
            setRevision(nextRevision);

            /* Не видаляємо новішу локальну чернетку іншої вкладки */

            const cached =
                readPortfolioServicesDraft(profileUid);

            let cacheCleared = true;

            if (
                !cached ||
                (
                    cached.baseRevision === baseRevision &&
                    JSON.stringify(cached.data) ===
                    JSON.stringify(
                        normalizePortfolioServices(draft)
                    )
                )
            ) {

                cacheCleared =
                    clearPortfolioServicesDraft(profileUid);

            }

            setDraftState(null);
            setBaseRevision(null);
            setRestoredDraft(null);

            setLoadError("");

            showPortfolioServicesToast(
                cacheCleared ? "success" : "warning",
                cacheCleared
                    ? "Послуги успішно збережено"
                    : "Послуги збережено, але кеш не очищено"
            );

            return true;

        } catch (error) {

            console.error(
                "Помилка збереження послуг:",
                error
            );

            if (error.code === "portfolio/conflict") {

                setData(error.latestData);
                setRevision(error.latestRevision);

                setLoadError("");

                showPortfolioServicesToast(
                    "warning",
                    "Дані змінено в іншій вкладці або на іншому пристрої"
                );

            } else {

                showPortfolioServicesToast(
                    "error",
                    cacheWarningRef.current
                        ? "Помилка збереження. Не закривайте сторінку"
                        : "Не вдалося зберегти послуги. Чернетка залишилася"
                );

            }

            return false;

        } finally {

            savingRef.current = false;
            setSaving(false);

        }

    };

    const hasConflict =
        draft !== null &&
        revision !== null &&
        baseRevision !== null &&
        revision !== baseRevision;

    return {
        data,
        draft,
        setDraft,
        restoredDraft,

        loading,
        saving,
        loadError,
        hasConflict,

        beginDraft,
        saveServices,
        discardDraft,
        reload,
    };

}