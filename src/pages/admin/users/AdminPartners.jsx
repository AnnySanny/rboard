import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    collection,
    getDocsFromServer,
    getDocFromServer,
    doc,
    runTransaction,
    serverTimestamp,
    setDoc,
    onSnapshot,
    arrayUnion,
    arrayRemove,
} from "firebase/firestore";
import Swal from "sweetalert2";

import {
    managePartnershipWithProgress,
} from "../../../utils/partners/managePartnership";
import AdminPartnerSettingsModal from "../../../components/admin/partners/AdminPartnerSettingsModal";

import {
    createAdminLog,
} from "../../../utils/admin/adminLogger";
import {
    Handshake,
    CheckCircle2,
    PauseCircle,
    Unlink,
    RefreshCw,
    Loader2,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import {
    auth,
    db,
} from "../../../firebase";

import UserFilterBar from "../../../components/ui/UserFilterBar";

import AdminPartnersTable from "../../../components/admin/partners/AdminPartnersTable";

import AdminPartnerMobileCard from "../../../components/admin/partners/AdminPartnerMobileCard";

import AdminPartnerDetailsModal from "../../../components/admin/partners/AdminPartnerDetailsModal";

import {
    PARTNER_SPECIALIZATIONS,
} from "../../../utils/partners/partnerSpecializations";

import {
    normalizeAdminPartner,
    getPartnerDate,
    getPartnerPaymentType,
    getPartnerPaymentLabel,
    getPartnerFeatures,
    PARTNER_PAYMENT_TYPES,
    getPartnerStatus,
} from "../../../utils/partners/adminPartnerUtils";

import {
    readAdminPartnersCache,
    saveAdminPartnersCache,
    invalidateAdminPartnersCache,
} from "../../../utils/cache/adminPartnersCache";


const PARTNERS_PER_PAGE = 20;
const PartnerToast = Swal.mixin({
    background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,

    didOpen: (toast) => {
        toast.addEventListener(
            "mouseenter",
            Swal.stopTimer
        );

        toast.addEventListener(
            "mouseleave",
            Swal.resumeTimer
        );
    },
});

const STATUS_OPTIONS = [
    {
        value: "all",
        label: "Усі статуси",
    },
    {
        value: "active",
        label: "Активні",
    },
    {
        value: "paused",
        label: "На паузі",
    },
    {
        value: "terminated",
        label: "Неактивні",
    },
    {
        value: "unknown",
        label: "Не визначено",
    },
];


const SORT_OPTIONS = [
    {
        value: "newest",
        label: "Спочатку нові",
    },
    {
        value: "oldest",
        label: "Спочатку старі",
    },
    {
        value: "alphabetical",
        label: "За назвою",
    },
];


const SPECIALIZATION_OPTIONS = [
    {
        value: "all",
        label: "Усі спеціалізації",
    },
    ...PARTNER_SPECIALIZATIONS,
];


const PAYMENT_OPTIONS = [
    {
        value: "all",
        label: "Усі умови",
    },

    ...PARTNER_PAYMENT_TYPES,
];


// =====================================
// КАРТКА ЛІЧИЛЬНИКА
// =====================================

const PartnerCounter = ({
    label,
    value,
    Icon,
    color,
    background,
    selected,
    onClick,
}) => (

    <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={`min-w-0 rounded-xl border p-3 text-left transition sm:p-4 ${selected
            ? "border-accent bg-accent-soft/40"
            : "border-border bg-muted/60 hover:border-accent-border"
            }`}
    >

        <div className="flex items-center gap-2">

            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${background} ${color}`}>

                <Icon size={16} strokeWidth={1.8} />

            </div>

            <span className="min-w-0 text-xs font-medium text-tertiary">

                {label}

            </span>

        </div>


        <p className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight ${color}`}>

            {value}

        </p>

    </button>

);


// =====================================
// ОСНОВНА СТОРІНКА
// =====================================

const AdminPartners = () => {

    const [partners, setPartners] = useState([]);
    const [hiddenPartnerUids, setHiddenPartnerUids] =
        useState([]);

    const [visibilityReady, setVisibilityReady] =
        useState(false);

    const [visibilitySaving, setVisibilitySaving] =
        useState(false);
    const [loading, setLoading] = useState(true);

    const [loadError, setLoadError] = useState("");

    const [refreshVersion, setRefreshVersion] =
        useState(0);


    // Пошук та фільтри

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [specializationFilter, setSpecializationFilter] =
        useState("all");

    const [paymentFilter, setPaymentFilter] =
        useState("all");

    const [sortOrder, setSortOrder] =
        useState("newest");


    // Пагінація

    const [currentPage, setCurrentPage] =
        useState(1);


    // Модалка

    const [selectedPartnerId, setSelectedPartnerId] =
        useState(null);
    const [settingsPartnerId, setSettingsPartnerId] =
        useState(null);

    const adminUid = auth.currentUser?.uid;
    useEffect(() => {
        if (!adminUid) return;

        setVisibilityReady(false);

        return onSnapshot(
            doc(db, "publicSettings", "partnerVisibility"),
            (snapshot) => {
                setHiddenPartnerUids(
                    snapshot.data()?.hiddenPartnerUids || []
                );

                setVisibilityReady(true);
            },
            (error) => {
                console.error(error);
                setVisibilityReady(false);
            }
        );
    }, [adminUid]);

    // =====================================
    // ЗАВАНТАЖЕННЯ ПАРТНЕРІВ
    // =====================================

    useEffect(() => {

        let active = true;

        const loadPartners = async () => {

            setLoading(true);
            setLoadError("");

            if (!adminUid) {

                setPartners([]);
                setLoadError(
                    "Не вдалося визначити адміністратора."
                );
                setLoading(false);

                return;
            }

            try {

                // Кеш використовуємо при першому відкритті

                const cached =
                    refreshVersion === 0
                        ? readAdminPartnersCache(adminUid)
                        : null;

                if (cached !== null) {

                    if (active) {
                        setPartners(cached);
                        setLoading(false);
                    }

                    return;
                }


                // Завантажуємо лише колекцію partners

                const snapshot = await getDocsFromServer(
                    collection(db, "partners")
                );

                const receivedPartners = await Promise.all(

                    snapshot.docs

                        .map(normalizeAdminPartner)

                        .filter(
                            (partner) =>
                                partner.hiddenFromAdminPartners !== true
                        )

                        .map(async (partner) => {

                            try {

                                const profileSnapshot =
                                    await getDocFromServer(
                                        doc(
                                            db,
                                            "publicProfiles",
                                            partner.ownerUid
                                        )
                                    );

                                const profile =
                                    profileSnapshot.data();

                                return {

                                    ...partner,

                                    businessName:
                                        profile?.login?.trim() ||
                                        partner.businessName,

                                    logoUrl:
                                        profile?.avatarUrl || "",

                                };

                            } catch (error) {

                                console.warn(
                                    "Не вдалося завантажити публічний профіль партнера:",
                                    partner.ownerUid,
                                    error
                                );

                                return {
                                    ...partner,
                                    logoUrl: "",
                                };

                            }

                        })

                );

                if (
                    !active ||
                    auth.currentUser?.uid !== adminUid
                ) {
                    return;
                }

                setPartners(receivedPartners);

                saveAdminPartnersCache(
                    adminUid,
                    receivedPartners
                );

            } catch (error) {

                console.error(
                    "Помилка завантаження партнерів:",
                    error
                );

                if (active) {

                    setLoadError(
                        "Не вдалося завантажити партнерів."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadPartners();

        return () => {
            active = false;
        };

    }, [adminUid, refreshVersion]);


    // =====================================
    // ОНОВЛЕННЯ
    // =====================================

    const handleRefresh = () => {

        if (loading) return;

        invalidateAdminPartnersCache();

        setRefreshVersion(
            (previous) => previous + 1
        );

    };
    const refreshSinglePartner = async (partnerId) => {

        invalidateAdminPartnersCache();

        try {

            const snapshot = await getDocFromServer(
                doc(db, "partners", partnerId)
            );

            if (
                !snapshot.exists() ||
                snapshot.data().hiddenFromAdminPartners === true
            ) {

                setPartners((previous) =>
                    previous.filter(
                        (item) => item.id !== partnerId
                    )
                );

                return true;

            }

            const updatedPartner =
                normalizeAdminPartner(snapshot);


            setPartners((previous) =>

                previous.map((item) =>

                    item.id === partnerId

                        ? {
                            ...updatedPartner,

                            // Зберігаємо дані публічного профілю

                            businessName: item.businessName,

                            logoUrl: item.logoUrl,
                        }

                        : item

                )

            );

            return true;

        } catch (error) {

            console.error(
                "Помилка оновлення партнера:",
                error
            );

            return false;

        }

    };

    // =====================================
    // ЛІЧИЛЬНИКИ
    // =====================================

    const statistics = useMemo(() => {

        return partners.reduce(
            (result, partner) => {

                result.total++;

                if (
                    partner.statusKey === "active"
                ) {
                    result.active++;
                }

                if (
                    partner.statusKey === "paused"
                ) {
                    result.paused++;
                }

                if (
                    partner.statusKey === "terminated"
                ) {
                    result.terminated++;
                }

                return result;

            },
            {
                total: 0,
                active: 0,
                paused: 0,
                terminated: 0,
            }
        );

    }, [partners]);


    // =====================================
    // ПОШУК, ФІЛЬТРАЦІЯ І СОРТУВАННЯ
    // =====================================

    const filteredPartners = useMemo(() => {

        const normalizedSearch =
            search.trim().toLowerCase();

        const result = partners.filter((partner) => {

            const matchesStatus =
                statusFilter === "all" ||
                partner.statusKey === statusFilter;


            const matchesSpecialization =
                specializationFilter === "all" ||
                partner.partnerType ===
                specializationFilter;


            const normalizedPayment =
                getPartnerPaymentType(partner);

            const matchesPayment =
                paymentFilter === "all" ||
                normalizedPayment === paymentFilter;


            const searchableText = [
                partner.businessName,
                partner.specializationLabel,
                partner.city,
                partner.ownerUid,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !normalizedSearch ||
                searchableText.includes(
                    normalizedSearch
                );

            return (
                matchesStatus &&
                matchesSpecialization &&
                matchesPayment &&
                matchesSearch
            );

        });


        result.sort((first, second) => {

            if (sortOrder === "alphabetical") {

                return first.businessName.localeCompare(
                    second.businessName,
                    "uk"
                );

            }

            const firstDate =
                getPartnerDate(
                    first.partnership?.startedAt ||
                    first.createdAt
                )?.getTime() || 0;

            const secondDate =
                getPartnerDate(
                    second.partnership?.startedAt ||
                    second.createdAt
                )?.getTime() || 0;

            return sortOrder === "oldest"
                ? firstDate - secondDate
                : secondDate - firstDate;

        });

        return result;

    }, [
        partners,
        search,
        statusFilter,
        specializationFilter,
        paymentFilter,
        sortOrder,
    ]);


    // =====================================
    // ПАГІНАЦІЯ
    // =====================================

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredPartners.length /
            PARTNERS_PER_PAGE
        )
    );

    const safePage = Math.min(
        currentPage,
        totalPages
    );

    const startIndex =
        (safePage - 1) * PARTNERS_PER_PAGE;

    const visiblePartners =
        filteredPartners
            .slice(
                startIndex,
                startIndex + PARTNERS_PER_PAGE
            )
            .map((partner) => ({
                ...partner,
                hiddenFromPublicPartners:
                    hiddenPartnerUids.includes(partner.ownerUid),
            }));

    // Зміна фільтра з поверненням на першу сторінку

    const changeFilter = (
        setter,
        value
    ) => {

        setter(value);
        setCurrentPage(1);

    };


    const resetFilters = () => {

        setSearch("");
        setStatusFilter("all");
        setSpecializationFilter("all");
        setPaymentFilter("all");
        setSortOrder("newest");
        setCurrentPage(1);

    };


    // =====================================
    // ДЕТАЛІ ПАРТНЕРА
    // =====================================

    const selectedPartner = partners.find(
        (partner) =>
            partner.id === selectedPartnerId
    );
    const settingsPartner = partners.find(
        (partner) =>
            partner.id === settingsPartnerId
    );
    const handlePartnerSettings = (partner) => {

        setSettingsPartnerId(partner.id);

    };


    const handlePartnerSettingsSaved = async (
        partner,
        result
    ) => {

        if (!result) return;

        setSettingsPartnerId(null);

        try {


            const updatedPartner = {

                ...partner,

                services: {
                    ...partner.services,
                    ...result.services,
                },

                partnership: {
                    ...partner.partnership,
                    paymentType: result.paymentType,
                },

            };


            // Оновлюємо партнера без повторного
            // завантаження всієї колекції

            setPartners((previous) =>

                previous.map((item) =>

                    item.id === partner.id

                        ? {
                            ...item,

                            services: {
                                ...item.services,
                                ...result.services,
                            },

                            partnership: {
                                ...item.partnership,
                                paymentType: result.paymentType,
                            },
                        }

                        : item

                )

            );


            // Очищаємо застарілий кеш

            invalidateAdminPartnersCache();


            // Журнал адміністративних дій

            try {

                const enabledServices =
                    getPartnerFeatures(updatedPartner)
                        .filter((item) => item.enabled)
                        .map((item) => item.label)
                        .join(", ");

                await createAdminLog({

                    action: "partner_settings_updated",

                    category: "users",

                    title: "Змінено налаштування партнерства",

                    description:
                        `Умови: ${getPartnerPaymentLabel(updatedPartner)}. ` +
                        `Послуги: ${enabledServices || "Не підключено"}.`,

                    targetId: partner.ownerUid,

                    targetName: partner.businessName,

                });

            } catch (error) {

                console.warn(
                    "Не вдалося створити адміністративний лог:",
                    error
                );

            }


            PartnerToast.fire({
                icon: "success",
                title: "Налаштування збережено",
            });

        } catch (error) {

            PartnerToast.fire({
                icon: "error",
                title: "Не вдалося зберегти налаштування",
                text: error.message,
                timer: 5000,
            });

        }

    };
    const openDetails = (partner) => {

        setSelectedPartnerId(partner.id);

    };
    const handleTogglePublicVisibility = async (partner) => {
        if (!visibilityReady || visibilitySaving) return;

        const isHidden = partner.hiddenFromPublicPartners;

        try {
            setVisibilitySaving(true);

            await setDoc(
                doc(db, "publicSettings", "partnerVisibility"),
                {
                    hiddenPartnerUids: isHidden
                        ? arrayRemove(partner.ownerUid)
                        : arrayUnion(partner.ownerUid),
                },
                { merge: true }
            );

            PartnerToast.fire({
                icon: "success",
                title: isHidden
                    ? "Партнера відображено"
                    : "Партнера приховано",
            });

        } catch (error) {
            console.error(error);

            PartnerToast.fire({
                icon: "error",
                title: "Не вдалося змінити видимість партнера",
            });
        } finally {
            setVisibilitySaving(false);
        }
    };
    const handlePausePartnership = async (partner) => {

        if (
            !["active", "paused"].includes(
                partner.statusKey
            )
        ) {
            return;
        }

        const isPaused =
            partner.statusKey === "paused";

        const confirmation = await Swal.fire({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

            icon: isPaused ? "question" : "warning",

            title: isPaused
                ? "Зняти паузу партнерства?"
                : "Призупинити партнерство?",

            text: isPaused
                ? "Призупинені оголошення будуть відновлені зі збереженими термінами."
                : "Видимими залишаться 10% активних оголошень із округленням вгору. Решта будуть призупинені зі збереженням термінів.",

            showCancelButton: true,
            cancelButtonColor: "#2861ed",
            confirmButtonText: isPaused
                ? "Зняти паузу"
                : "Призупинити",

            cancelButtonText: "Скасувати",

            confirmButtonColor: isPaused
                ? "#81dcbb"
                : "#d97706",

        });

        if (!confirmation.isConfirmed) return;

        try {

            const result =
                await managePartnershipWithProgress({
                    uid: partner.ownerUid,
                    enabled: true,
                    partnerType: partner.partnerType,
                    pauseAction: isPaused
                        ? "resumed"
                        : "paused",
                });

            const refreshed =
                await refreshSinglePartner(partner.id);

            PartnerToast.fire({

                icon: !refreshed
                    ? "warning"
                    : result.changed
                        ? "success"
                        : "info",

                title: result.changed
                    ? isPaused
                        ? "Паузу партнерства знято"
                        : "Партнерство призупинено"
                    : "Статус не змінився",

                text: !refreshed
                    ? "Не вдалося оновити рядок. Оновіть список вручну."
                    : `Оголошень змінено: ${result.affectedListings || 0}`,

            });

        } catch (error) {

            PartnerToast.fire({

                icon: "error",

                title: "Не вдалося виконати операцію",

                text: error.message ||
                    "Виникла невідома помилка.",

                timer: 5000,

            });

        }
    };
    const handleDeletePartner = async (partner) => {

        if (partner.statusKey !== "terminated") {
            return;
        }

        const confirmation = await Swal.fire({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

            icon: "warning",

            title: "Видалити зі списку партнерів?",

            text: "Партнер більше не відображатиметься у списку. Акаунт, оголошення та історія співпраці будуть збережені.",

            showCancelButton: true,

            confirmButtonText: "Видалити",

            cancelButtonText: "Скасувати",

            confirmButtonColor: "#dc2626",

            cancelButtonColor: "#2861ed",



        });

        if (!confirmation.isConfirmed) return;

        try {

            const partnerRef = doc(
                db,
                "partners",
                partner.id
            );

            await runTransaction(
                db,
                async (transaction) => {

                    const snapshot =
                        await transaction.get(partnerRef);

                    if (!snapshot.exists()) {
                        throw new Error(
                            "Партнера не знайдено."
                        );
                    }

                    const data = snapshot.data();

                    if (
                        data.active !== false ||
                        getPartnerStatus(data) !== "terminated" ||
                        data.partnershipOperation
                    ) {
                        throw new Error(
                            "Спочатку розірвіть партнерство або дочекайтеся завершення поточної операції."
                        );
                    }

                    transaction.update(
                        partnerRef,
                        {
                            hiddenFromAdminPartners: true,

                            hiddenFromAdminPartnersAt:
                                serverTimestamp(),

                            updatedAt:
                                serverTimestamp(),
                        }
                    );

                }
            );


            // Прибираємо партнера зі списку

            setPartners((previous) =>
                previous.filter(
                    (item) => item.id !== partner.id
                )
            );


            // Закриваємо деталі, якщо вони відкриті

            setSelectedPartnerId((previous) =>
                previous === partner.id
                    ? null
                    : previous
            );


            // Очищаємо кеш

            invalidateAdminPartnersCache();


            // Журнал адміністративних дій

            try {

                await createAdminLog({

                    action: "partner_removed_from_list",

                    category: "users",

                    title: "Партнера видалено зі списку",

                    description:
                        "Запис партнерства та оголошення збережено.",

                    targetId: partner.ownerUid,

                    targetName: partner.businessName,

                });

            } catch (error) {

                console.warn(
                    "Не вдалося створити адміністративний лог:",
                    error
                );

            }


            PartnerToast.fire({
                icon: "success",
                title: "Партнера видалено зі списку",
            });

        } catch (error) {

            PartnerToast.fire({

                icon: "error",

                title: "Не вдалося видалити партнера",

                text: error.message ||
                    "Виникла невідома помилка.",

                timer: 5000,

            });

        }

    };
    const handleChangePartnership = async (partner) => {

        const enabled =
            partner.statusKey === "terminated";

        const confirmation = await Swal.fire({
            background: "rgb(var(--color-elevated))", color: "rgb(var(--color-primary))",

            icon: enabled ? "question" : "warning",

            title: enabled
                ? "Відновити партнерство?"
                : "Розірвати партнерство?",

            text: enabled
                ? "Партнерські можливості та збережені оголошення будуть відновлені."
                : "Партнерські можливості й оголошення будуть приховані. Дані збережуться.",

            showCancelButton: true,
            cancelButtonColor: "#2861ed",
            confirmButtonText: enabled
                ? "Відновити"
                : "Розірвати",

            cancelButtonText: "Скасувати",

            confirmButtonColor: enabled
                ? "#81dcbb"
                : "#dc2626",

        });

        if (!confirmation.isConfirmed) return;

        try {

            const result =
                await managePartnershipWithProgress({
                    uid: partner.ownerUid,
                    enabled,
                    partnerType: partner.partnerType,
                });

            const refreshed =
                await refreshSinglePartner(partner.id);

            PartnerToast.fire({

                icon: !refreshed
                    ? "warning"
                    : result.changed
                        ? "success"
                        : "info",

                title: result.changed
                    ? enabled
                        ? "Партнерство відновлено"
                        : "Партнерство розірвано"
                    : "Статус не змінився",

                text: !refreshed
                    ? "Не вдалося оновити рядок. Оновіть список вручну."
                    : `Оголошень змінено: ${result.affectedListings || 0}`,

            });

        } catch (error) {

            PartnerToast.fire({

                icon: "error",

                title: "Не вдалося виконати операцію",

                text: error.message ||
                    "Виникла невідома помилка.",

                timer: 5000,

            });

        }

    };

    return (

        <section className="min-w-0 space-y-4 sm:space-y-6">


            {/* ===================================== */}
            {/* ВСТУПНИЙ БЛОК */}
            {/* ===================================== */}

            <div className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-8">

                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-accent">

                    <Handshake
                        size={18}
                        strokeWidth={1.8}
                    />

                    Керування сервісом

                </div>


                <h1 className="mt-2 text-3xl font-black tracking-tight text-primary sm:text-4xl">

                    Партнери

                </h1>


                <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">

                    Керуйте співпрацею з партнерами RBoard,
                    умовами партнерства та доступними
                    можливостями на платформі.

                </p>


                {/* Лічильники */}

                <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4 sm:gap-3">

                    {[
                        {
                            key: "all",
                            label: "Всього",
                            value: statistics.total,
                            Icon: Handshake,
                            color: "text-accent",
                            background: "bg-accent-soft",
                        },
                        {
                            key: "active",
                            label: "Активні",
                            value: statistics.active,
                            Icon: CheckCircle2,
                            color: "text-success",
                            background: "bg-success-soft",
                        },
                        {
                            key: "paused",
                            label: "На паузі",
                            value: statistics.paused,
                            Icon: PauseCircle,
                            color: "text-warning",
                            background: "bg-warning-soft",
                        },
                        {
                            key: "terminated",
                            label: "Неактивні",
                            value: statistics.terminated,
                            Icon: Unlink,
                            color: "text-danger",
                            background: "bg-danger-soft",
                        },
                    ].map((item) => (

                        <PartnerCounter
                            key={item.key}
                            label={item.label}
                            value={
                                loading || loadError
                                    ? "—"
                                    : item.value
                            }
                            Icon={item.Icon}
                            color={item.color}
                            background={item.background}
                            selected={
                                statusFilter === item.key
                            }
                            onClick={() =>
                                changeFilter(
                                    setStatusFilter,
                                    item.key
                                )
                            }
                        />

                    ))}

                </div>

            </div>


            {/* ===================================== */}
            {/* ПОШУК ТА ФІЛЬТРИ */}
            {/* ===================================== */}

            <div className="rounded-2xl border border-border bg-surface p-3 shadow-card sm:p-4">

                <UserFilterBar

                    search={search}

                    onSearchChange={(value) =>
                        changeFilter(
                            setSearch,
                            value
                        )
                    }

                    searchPlaceholder="Пошук партнера..."

                    primaryFilter={{
                        id: "status",
                        label: "Статус",
                        value: statusFilter,
                        defaultValue: "all",
                        options: STATUS_OPTIONS,
                        onChange: (value) =>
                            changeFilter(
                                setStatusFilter,
                                value
                            ),
                    }}

                    filters={[
                        {
                            id: "specialization",
                            label: "Спеціалізація",
                            value: specializationFilter,
                            defaultValue: "all",
                            options: SPECIALIZATION_OPTIONS,
                            onChange: (value) =>
                                changeFilter(
                                    setSpecializationFilter,
                                    value
                                ),
                        },
                        {
                            id: "payment",
                            label: "Умови партнерства",
                            value: paymentFilter,
                            defaultValue: "all",
                            options: PAYMENT_OPTIONS,
                            onChange: (value) =>
                                changeFilter(
                                    setPaymentFilter,
                                    value
                                ),
                        },
                    ]}

                    sort={{
                        id: "sort",
                        label: "Сортування",
                        value: sortOrder,
                        defaultValue: "newest",
                        options: SORT_OPTIONS,
                        onChange: (value) =>
                            changeFilter(
                                setSortOrder,
                                value
                            ),
                    }}

                    onReset={resetFilters}

                />


                {/* Кількість та оновлення */}

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">

                    <p className="text-xs text-tertiary">

                        {loading || loadError
                            ? "Партнери"
                            : `Знайдено: ${filteredPartners.length} з ${partners.length}`}

                    </p>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={loading}
                        title="Оновити список партнерів"
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-tertiary transition hover:border-accent-border hover:text-accent disabled:opacity-50"
                    >

                        <RefreshCw
                            size={14}
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Оновити

                    </button>

                </div>

            </div>


            {/* ===================================== */}
            {/* ЗАВАНТАЖЕННЯ */}
            {/* ===================================== */}

            {loading && (

                <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface">

                    <Loader2
                        size={26}
                        className="animate-spin text-accent"
                    />

                    <p className="text-sm text-tertiary">
                        Завантаження партнерів...
                    </p>

                </div>

            )}


            {/* ===================================== */}
            {/* ПОМИЛКА */}
            {/* ===================================== */}

            {!loading && loadError && (

                <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-center">

                    <AlertCircle
                        size={25}
                        className="mx-auto text-danger"
                    />

                    <p className="mt-2 text-sm text-danger">
                        {loadError}
                    </p>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="mt-3 text-xs font-medium text-danger hover:underline"
                    >
                        Спробувати ще раз
                    </button>

                </div>

            )}


            {/* ===================================== */}
            {/* НІЧОГО НЕ ЗНАЙДЕНО */}
            {/* ===================================== */}

            {!loading &&
                !loadError &&
                filteredPartners.length === 0 && (

                    <div className="rounded-2xl border border-dashed border-border-strong bg-surface px-5 py-12 text-center">

                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-tertiary">

                            <Handshake size={24} />

                        </div>

                        <h3 className="mt-3 text-base font-medium text-primary">

                            {partners.length === 0
                                ? "Партнерів поки немає"
                                : "Партнерів не знайдено"}

                        </h3>

                        <p className="mt-1 text-sm text-tertiary">

                            {partners.length === 0
                                ? "Надайте користувачу партнерський статус."
                                : "Спробуйте змінити пошук або фільтри."}

                        </p>

                        {partners.length > 0 && (

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-4 rounded-lg border border-accent-border bg-accent-soft px-4 py-2 text-xs font-medium text-accent transition hover:bg-accent/20"
                            >
                                Скинути фільтри
                            </button>

                        )}

                    </div>

                )}


            {/* ===================================== */}
            {/* ПАРТНЕРИ */}
            {/* ===================================== */}

            {!loading &&
                !loadError &&
                visiblePartners.length > 0 && (

                    <>

                        {/* Комп'ютерна таблиця */}

                        <AdminPartnersTable
                            partners={visiblePartners}
                            onDetails={openDetails}
                            onChangePartnership={handleChangePartnership}
                            onSettings={handlePartnerSettings}
                            onDeletePartner={handleDeletePartner}
                            onPausePartnership={handlePausePartnership}
                            onTogglePublicVisibility={
                                visibilityReady && !visibilitySaving
                                    ? handleTogglePublicVisibility
                                    : undefined
                            }
                        />


                        {/* Мобільні картки */}

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">

                            {visiblePartners.map(
                                (partner) => (

                                    <AdminPartnerMobileCard
                                        key={partner.id}
                                        partner={partner}
                                        onDetails={openDetails}
                                        onChangePartnership={handleChangePartnership}
                                        onSettings={handlePartnerSettings}
                                        onDeletePartner={handleDeletePartner}
                                        onPausePartnership={handlePausePartnership}
                                        onTogglePublicVisibility={
                                            visibilityReady && !visibilitySaving
                                                ? handleTogglePublicVisibility
                                                : undefined
                                        }
                                    />

                                )
                            )}

                        </div>


                        {/* Пагінація */}

                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">

                            <p className="text-xs text-tertiary">

                                Показано {startIndex + 1}–
                                {startIndex + visiblePartners.length}
                                {" з "}
                                {filteredPartners.length}

                            </p>


                            {totalPages > 1 && (

                                <div className="flex items-center gap-2">

                                    <button
                                        type="button"
                                        disabled={safePage === 1}
                                        onClick={() =>
                                            setCurrentPage(
                                                safePage - 1
                                            )
                                        }
                                        aria-label="Попередня сторінка"
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-tertiary hover:bg-accent-soft disabled:opacity-30"
                                    >

                                        <ChevronLeft size={17} />

                                    </button>


                                    <span className="text-xs tabular-nums text-tertiary">

                                        {safePage} / {totalPages}

                                    </span>


                                    <button
                                        type="button"
                                        disabled={
                                            safePage >= totalPages
                                        }
                                        onClick={() =>
                                            setCurrentPage(
                                                safePage + 1
                                            )
                                        }
                                        aria-label="Наступна сторінка"
                                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-tertiary hover:bg-accent-soft disabled:opacity-30"
                                    >

                                        <ChevronRight size={17} />

                                    </button>

                                </div>

                            )}

                        </div>

                    </>

                )}


            {/* ===================================== */}
            {/* МОДАЛКА */}
            {/* ===================================== */}

            {selectedPartner && (

                <AdminPartnerDetailsModal
                    partner={selectedPartner}
                    onClose={() =>
                        setSelectedPartnerId(null)
                    }
                />

            )}
            {/* НАЛАШТУВАННЯ ПАРТНЕРСТВА */}

            {settingsPartner && (

                <AdminPartnerSettingsModal
                    key={settingsPartner.id}
                    partner={settingsPartner}
                    onClose={() =>
                        setSettingsPartnerId(null)
                    }
                    onSaved={(result) =>
                        handlePartnerSettingsSaved(
                            settingsPartner,
                            result
                        )
                    }
                />

            )}
        </section>

    );

};

export default AdminPartners;