import {
    collection,
    doc,
    query,
    where,
    limit,
    getDocsFromServer,
    runTransaction,
    serverTimestamp,
    Timestamp,
    increment,
    deleteField,
} from "firebase/firestore";

import Swal from "sweetalert2";

import { db } from "../../firebase";

import {
    PARTNER_SPECIALIZATIONS,
    getPartnerSpecializationLabel,
} from "./partnerSpecializations";

import {
    createAdminLog,
} from "../admin/adminLogger";

import {
    invalidatePartnerRosterCache,
} from "../cache/homeListingsCache";

import {
    invalidateUserListingsCache,
} from "../cache/userListingsCache";

import {
    invalidateAdminPartnersCache,
} from "../cache/adminPartnersCache";


const MAX_LISTINGS = 200;
const PAUSE_VISIBLE_PERCENT = 10;

// =====================================
// ОНОВЛЕННЯ ПАРТНЕРСЬКОГО СТАТУСУ
// =====================================

const writePartnershipState = (
    transaction,
    {
        uid,
        userRef,
        profileRef,
        partnerRef,
        user,
        partner,
        enabled,
        partnerType,
        action,
        operationId,
        visibleLimit = 0,
    }
) => {

    const fields = enabled
        ? {
            partner: true,
            partnerType,
        }
        : {
            partner: false,
        };

    transaction.update(userRef, fields);
    transaction.update(profileRef, fields);

    const partnership = {};

    if (!partner) {
        partnership.startedAt = serverTimestamp();
    }

    if (action === "terminated") {

        partnership.terminatedAt = serverTimestamp();

        partnership.restrictionId = operationId;

        partnership.pauseRestrictionId = deleteField();

        partnership.pauseVisibleLimit = deleteField();
    }

    if (action === "restored") {

        partnership.restoredAt = serverTimestamp();

        partnership.restrictionId = deleteField();

    }
    if (action === "paused") {
        partnership.pausedAt = serverTimestamp();
        partnership.pauseRestrictionId = operationId;
        partnership.pauseVisibleLimit = visibleLimit;
    }

    if (action === "resumed") {
        partnership.resumedAt = serverTimestamp();
        partnership.pauseRestrictionId = deleteField();
        partnership.pauseVisibleLimit = deleteField();
    }
    transaction.set(
        partnerRef,
        {
            ...(!partner ? {
                ownerUid: uid,
                businessName: user.login || "",
                description: "",
                logoUrl: "",
                coverUrl: "",
                city: "",
                address: "",
                contacts: {},
                published: false,
                createdAt: serverTimestamp(),
            } : {}),

            ownerUid: uid,

            partnerType,

            active: enabled,

            partnershipStatus:
                action === "paused"
                    ? "paused"
                    : enabled
                        ? "active"
                        : "terminated",

            ...(Object.keys(partnership).length > 0
                ? { partnership }
                : {}),

            partnershipOperation: deleteField(),
            ...(enabled
                ? {
                    hiddenFromAdminPartners: deleteField(),

                    hiddenFromAdminPartnersAt: deleteField(),
                }
                : {}),
            updatedAt: serverTimestamp(),
        },
        { merge: true }
    );


    // Єдиний сигнал для синхронізації кешу

    transaction.set(
        doc(db, "system", "publicPartnerState"),
        {
            version: increment(1),

            partners: {
                [uid]: {
                    active: enabled,
                    version: increment(1),
                },
            },

            updatedAt: serverTimestamp(),
        },
        { merge: true }
    );

};


// =====================================
// ПЕРЕВІРКА КОРИСТУВАЧА
// =====================================

const validateUser = (snapshot, enabled) => {

    if (!snapshot.exists()) {
        throw new Error("Користувача не знайдено.");
    }

    const user = snapshot.data();

    if (user.role !== "user") {
        throw new Error(
            "Неприпустимий тип користувача."
        );
    }

    if (enabled && user.blocked === true) {
        throw new Error(
            "Спочатку розблокуйте користувача."
        );
    }

    return user;

};


// =====================================
// ОСНОВНА ОПЕРАЦІЯ
// =====================================

export const managePartnership = async ({
    uid,
    enabled,
    partnerType,
    pauseAction = null,
    onProgress = () => { },
}) => {

    if (!uid || typeof enabled !== "boolean") {
        throw new Error("Некоректні параметри операції.");
    }
    if (
        pauseAction !== null &&
        (
            !["paused", "resumed"].includes(pauseAction) ||
            enabled !== true
        )
    ) {
        throw new Error(
            "Некоректні параметри призупинення."
        );
    }
    const userRef = doc(db, "users", uid);

    const profileRef = doc(db, "publicProfiles", uid);

    const partnerRef = doc(db, "partners", uid);

    // Генерація ID локально, без запису в Firestore
    const newOperationId = doc(
        collection(db, "partners")
    ).id;

    let operationId = null;
    let result;


    try {

        onProgress(0);


        // =====================================
        // ПЕРЕВІРКА ТА БЛОКУВАННЯ ОПЕРАЦІЇ
        // =====================================

        const plan = await runTransaction(
            db,
            async (transaction) => {

                const [userSnapshot, partnerSnapshot] =
                    await Promise.all([
                        transaction.get(userRef),
                        transaction.get(partnerRef),
                    ]);

                const user = validateUser(
                    userSnapshot,
                    enabled
                );

                const partner = partnerSnapshot.exists()
                    ? partnerSnapshot.data()
                    : null;

                const currentType =
                    partner?.partnerType ||
                    user.partnerType ||
                    "";

                const selectedType = enabled
                    ? partnerType || currentType
                    : currentType;

                if (
                    enabled &&
                    !PARTNER_SPECIALIZATIONS.some(
                        (item) =>
                            item.value === selectedType
                    )
                ) {
                    throw new Error(
                        "Оберіть спеціалізацію."
                    );
                }

                if (
                    partner?.partnershipStatus === "paused" &&
                    !pauseAction &&
                    enabled
                ) {
                    throw new Error(
                        "Спочатку зніміть паузу партнерства."
                    );
                }

                const existingOperation =
                    partner?.partnershipOperation;


                // Продовження незавершеної операції

                if (existingOperation) {

                    if (
                        existingOperation.enabled !== enabled ||
                        existingOperation.partnerType !== selectedType ||
                        (
                            pauseAction
                                ? existingOperation.action !== pauseAction
                                : ["paused", "resumed"].includes(
                                    existingOperation.action
                                )
                        )
                    ) {
                        throw new Error(
                            "Спочатку завершіть попередню операцію."
                        );
                    }

                    return {
                        operationId: existingOperation.id,
                        partnerType: selectedType,
                        action: existingOperation.action,
                        wasPaused:
                            partner?.partnershipStatus === "paused",
                    };

                }
                if (pauseAction) {

                    if (
                        user.partner !== true ||
                        partner?.active !== true ||
                        selectedType !== currentType
                    ) {
                        throw new Error(
                            "Партнерство неактивне або змінено спеціалізацію."
                        );
                    }

                    const currentStatus =
                        partner.partnershipStatus || "active";

                    if (
                        (pauseAction === "paused" &&
                            currentStatus === "paused") ||
                        (pauseAction === "resumed" &&
                            currentStatus === "active")
                    ) {
                        return {
                            done: true,
                            changed: false,
                        };
                    }

                    if (
                        (pauseAction === "paused" &&
                            currentStatus !== "active") ||
                        (pauseAction === "resumed" &&
                            currentStatus !== "paused")
                    ) {
                        throw new Error(
                            "Неприпустимий стан партнерства."
                        );
                    }

                }

                // Повторне натискання без зміни стану

                if (
                    !pauseAction &&
                    enabled &&
                    user.partner === true &&
                    partner?.active === true &&
                    currentType === selectedType
                ) {
                    return {
                        done: true,
                        changed: false,
                    };
                }

                if (
                    !enabled &&
                    user.partner !== true &&
                    partner?.active !== true
                ) {
                    return {
                        done: true,
                        changed: false,
                    };
                }

                if (!enabled && !partner) {
                    throw new Error(
                        "Документ партнера відсутній."
                    );
                }


                // Визначаємо тип адміністративної дії

                const action = pauseAction || (
                    !enabled
                        ? "terminated"
                        : !partner
                            ? "granted"
                            : user.partner === true
                                ? "updated"
                                : "restored"
                );


                // При відновленні зберігаємо спеціалізацію

                if (
                    action === "restored" &&
                    currentType &&
                    selectedType !== currentType
                ) {
                    throw new Error(
                        "Спочатку відновіть попередню спеціалізацію."
                    );
                }


                // Надання та зміна спеціалізації
                // не потребують обробки оголошень

                if (
                    action === "granted" ||
                    action === "updated"
                ) {

                    writePartnershipState(
                        transaction,
                        {
                            uid,
                            userRef,
                            profileRef,
                            partnerRef,
                            user,
                            partner,
                            enabled,
                            partnerType: selectedType,
                            action,
                        }
                    );

                    return {
                        done: true,
                        changed: true,
                        action,
                        partnerType: selectedType,
                        businessName: user.login || "",
                        affectedListings: 0,
                    };

                }


                // Тимчасове блокування операції.
                // Потрібне для захисту від одночасних змін.

                transaction.update(
                    partnerRef,
                    {
                        partnershipOperation: {
                            id: newOperationId,
                            enabled,
                            action,
                            partnerType: selectedType,
                            startedAt: serverTimestamp(),
                        },
                    }
                );

                return {
                    operationId: newOperationId,
                    partnerType: selectedType,
                    action,
                    wasPaused:
                        partner?.partnershipStatus === "paused",
                };

            }
        );


        if (plan.done) {

            result = plan;

        } else {

            operationId = plan.operationId;

            onProgress(1);


            // =====================================
            // ОТРИМУЄМО ЛИШЕ ПОТРІБНІ ОГОЛОШЕННЯ
            // =====================================

            const constraints = [
                where("partnerUid", "==", uid),
                where("listingKind", "==", "partner"),
                where(
                    "status",
                    "==",
                    plan.action === "paused"
                        ? "approved"
                        : plan.action === "resumed"
                            ? "partner_paused"
                            : enabled
                                ? "partner_terminated"
                                : "approved"
                ),
            ];

            if (!enabled || plan.action === "paused") {

                constraints.push(
                    where(
                        "expiresAt",
                        ">",
                        Timestamp.now()
                    )
                );

            }

            const snapshot = await getDocsFromServer(
                query(
                    collection(db, "listings"),
                    ...constraints,
                    limit(MAX_LISTINGS + 1)
                )
            );

            if (snapshot.size > MAX_LISTINGS) {

                throw new Error(
                    `Понад ${MAX_LISTINGS} оголошень. ` +
                    "Потрібна окрема пакетна обробка."
                );

            }
            const listingDocuments = [...snapshot.docs];

            if (
                plan.action === "terminated" &&
                plan.wasPaused
            ) {
                const pausedSnapshot = await getDocsFromServer(
                    query(
                        collection(db, "listings"),

                        where("partnerUid", "==", uid),

                        where("listingKind", "==", "partner"),

                        where("status", "==", "partner_paused"),

                        limit(
                            MAX_LISTINGS + 1 -
                            listingDocuments.length
                        )
                    )
                );

                listingDocuments.push(
                    ...pausedSnapshot.docs
                );

                if (listingDocuments.length > MAX_LISTINGS) {
                    throw new Error(
                        `Понад ${MAX_LISTINGS} оголошень. ` +
                        "Потрібна окрема пакетна обробка."
                    );
                }
            }
            onProgress(2, listingDocuments.length);


            // =====================================
            // АТОМАРНЕ ОНОВЛЕННЯ ОГОЛОШЕНЬ
            // =====================================

            onProgress(3, listingDocuments.length);

            result = await runTransaction(
                db,
                async (transaction) => {

                    const [
                        userSnapshot,
                        partnerSnapshot,
                        ...listingSnapshots
                    ] = await Promise.all([
                        transaction.get(userRef),
                        transaction.get(partnerRef),

                        ...listingDocuments.map(
                            (item) =>
                                transaction.get(item.ref)
                        ),
                    ]);

                    const user = validateUser(
                        userSnapshot,
                        enabled
                    );

                    const partner =
                        partnerSnapshot.data();

                    if (
                        partner?.partnershipOperation?.id !==
                        operationId
                    ) {
                        throw new Error(
                            "Стан партнерства вже змінився."
                        );
                    }

                    const now = Timestamp.now();

                    let affectedListings = 0;

                    // Оголошення, які залишаються видимими під час паузи

                    let visibleLimit = 0;

                    const visibleListingIds = new Set();

                    if (plan.action === "paused") {

                        const activeListings = listingSnapshots
                            .filter((item) => {

                                if (!item.exists()) return false;

                                const listing = item.data();

                                return (
                                    listing.partnerUid === uid &&
                                    listing.author?.uid === uid &&
                                    listing.listingKind === "partner" &&
                                    listing.status === "approved" &&
                                    !listing.partnerRestriction &&
                                    listing.expiresAt?.toMillis?.() >
                                    now.toMillis()
                                );
                            })
                            .sort((a, b) => {

                                const aTime =
                                    a.data().createdAt?.toMillis?.() || 0;

                                const bTime =
                                    b.data().createdAt?.toMillis?.() || 0;

                                return (
                                    bTime - aTime ||
                                    a.id.localeCompare(b.id)
                                );
                            });

                        visibleLimit = Math.ceil(
                            activeListings.length *
                            PAUSE_VISIBLE_PERCENT / 100
                        );

                        activeListings
                            .slice(0, visibleLimit)
                            .forEach((item) => {
                                visibleListingIds.add(item.id);
                            });
                    }
                    for (const item of listingSnapshots) {

                        if (!item.exists()) continue;

                        const listing = item.data();

                        if (
                            listing.partnerUid !== uid ||
                            listing.author?.uid !== uid ||
                            listing.listingKind !== "partner"
                        ) {
                            continue;
                        }
                        if (
                            plan.action === "paused" &&
                            visibleListingIds.has(item.id)
                        ) {
                            continue;
                        }

                        // =====================================
                        // РОЗРИВ АБО ПРИЗУПИНЕННЯ ПАРТНЕРСТВА
                        // =====================================
                        if (
                            plan.action === "terminated" &&
                            listing.status === "partner_paused"
                        ) {
                            const restriction =
                                listing.partnerRestriction;

                            if (
                                !partner.partnership?.pauseRestrictionId ||
                                restriction?.operationId !==
                                partner.partnership.pauseRestrictionId ||
                                restriction?.previousStatus !== "approved" ||
                                !Number.isFinite(restriction?.remainingMs) ||
                                restriction.remainingMs <= 0
                            ) {
                                throw new Error(
                                    "Некоректні дані призупиненого оголошення."
                                );
                            }

                            transaction.update(
                                item.ref,
                                {
                                    status: "partner_terminated",

                                    expiresAt: null,

                                    partnerRestriction: {
                                        ...restriction,
                                        operationId,
                                    },

                                    updatedAt: serverTimestamp(),
                                }
                            );

                            affectedListings++;

                            continue;
                        }
                        if (!enabled || plan.action === "paused") {

                            if (
                                listing.status !== "approved" ||
                                listing.partnerRestriction
                            ) {
                                continue;
                            }

                            const expiresAt =
                                listing.expiresAt?.toMillis?.();

                            if (!Number.isFinite(expiresAt)) {
                                continue;
                            }

                            const remainingMs =
                                expiresAt - now.toMillis();

                            if (remainingMs <= 0) continue;


                            transaction.update(
                                item.ref,
                                {
                                    status: plan.action === "paused"
                                        ? "partner_paused"
                                        : "partner_terminated",

                                    expiresAt: null,

                                    partnerRestriction: {
                                        operationId,
                                        previousStatus: "approved",
                                        remainingMs,
                                        restrictedAt:
                                            serverTimestamp(),
                                    },

                                    updatedAt: serverTimestamp(),
                                }
                            );

                            affectedListings++;

                            continue;

                        }


                        // =====================================
                        // ВІДНОВЛЕННЯ ПАРТНЕРСТВА
                        // =====================================

                        const restriction =
                            listing.partnerRestriction;

                        const expectedStatus =
                            plan.action === "resumed"
                                ? "partner_paused"
                                : "partner_terminated";

                        const expectedRestrictionId =
                            plan.action === "resumed"
                                ? partner.partnership?.pauseRestrictionId
                                : partner.partnership?.restrictionId;

                        if (
                            listing.status !== expectedStatus ||
                            !expectedRestrictionId ||
                            restriction?.operationId !== expectedRestrictionId ||
                            restriction?.previousStatus !== "approved" ||
                            listing.partnerType !== plan.partnerType ||
                            !Number.isFinite(
                                restriction?.remainingMs
                            ) ||
                            restriction.remainingMs <= 0
                        ) {
                            continue;
                        }

                        transaction.update(
                            item.ref,
                            {
                                status: "approved",

                                expiresAt: Timestamp.fromMillis(
                                    now.toMillis() +
                                    restriction.remainingMs
                                ),

                                partnerRestriction: deleteField(),

                                updatedAt: serverTimestamp(),
                            }
                        );

                        affectedListings++;

                    }


                    // Партнерський статус і оголошення
                    // зберігаються в одній транзакції

                    writePartnershipState(
                        transaction,
                        {
                            uid,
                            userRef,
                            profileRef,
                            partnerRef,
                            user,
                            partner,
                            enabled,
                            partnerType: plan.partnerType,
                            action: plan.action,
                            operationId,
                            visibleLimit,
                        }
                    );

                    return {
                        changed: true,
                        action: plan.action,
                        partnerType: plan.partnerType,
                        businessName: user.login || "",
                        affectedListings,
                    };

                }
            );

        }

    } catch (error) {


        // При помилці знімаємо блокування,
        // якщо воно досі належить цій операції

        if (operationId) {

            try {

                await runTransaction(
                    db,
                    async (transaction) => {

                        const snapshot =
                            await transaction.get(partnerRef);

                        if (
                            snapshot.exists() &&
                            snapshot.data()
                                .partnershipOperation?.id ===
                            operationId
                        ) {

                            transaction.update(
                                partnerRef,
                                {
                                    partnershipOperation:
                                        deleteField(),
                                }
                            );

                        }

                    }
                );

            } catch (unlockError) {

                console.error(
                    "Не вдалося зняти блокування:",
                    unlockError
                );

            }

        }

        throw error;

    }


    // =====================================
    // КЕШУВАННЯ ТА ЖУРНАЛ
    // =====================================

    if (result.changed) {

        onProgress(4, result.affectedListings);

        invalidatePartnerRosterCache();

        invalidateUserListingsCache(uid);

        invalidateAdminPartnersCache();

        const titles = {
            granted: "Надано партнерство",
            updated: "Змінено спеціалізацію",
            terminated: "Розірвано партнерство",
            restored: "Відновлено партнерство",
            paused: "Призупинено партнерство",
            resumed: "Знято паузу партнерства",
        };

        const logActions = {
            granted: "user_partner_enabled",
            updated: "user_partner_specialization_updated",
            terminated: "user_partner_disabled",
            restored: "user_partner_restored",
            paused: "user_partner_paused",
            resumed: "user_partner_resumed",
        };

        await createAdminLog({
            action: logActions[result.action],

            category: "users",

            title: titles[result.action],

            description:
                `${result.businessName}. ` +
                `Спеціалізація: ${getPartnerSpecializationLabel(
                    result.partnerType
                )
                }. ` +
                `Змінено оголошень: ${result.affectedListings
                }.`,

            targetId: uid,

            targetName: result.businessName,
        });

    }

    onProgress(5, result.affectedListings || 0);

    return result;

};
export const managePartnershipWithProgress = async (
    options
) => {

    const { enabled, pauseAction } = options;

    const steps = [
        "Перевірка партнерського статусу",

        "Завантаження необхідних оголошень",

        pauseAction === "paused"
            ? "Визначення 10% видимих оголошень"
            : pauseAction === "resumed" || enabled
                ? "Підготовка термінів публікації"
                : "Збереження залишку термінів",

        pauseAction === "paused"
            ? "Призупинення оголошень"
            : pauseAction === "resumed"
                ? "Відновлення призупинених оголошень"
                : enabled
                    ? "Відновлення магазину та оголошень"
                    : "Приховування магазину та оголошень",

        "Оновлення кешу та журналу дій",
    ];

    const renderProgress = (
        currentStep,
        count = null
    ) => `

        <div style="text-align:left;padding:8px 0">

            <div style="
                display:flex;
                justify-content:space-between;
                font-size:12px;
                color:#64748b;
                margin-bottom:10px;
            ">
                <span>Виконання операції</span>
                <span>${Math.min(currentStep + 1, 5)} / 5</span>
            </div>

            <div style="
                height:7px;
                border-radius:20px;
                background:#e2e8f0;
                overflow:hidden;
                margin-bottom:20px;
            ">
                <div style="
                    height:100%;
                    width:${currentStep * 20}%;
                    background:#2861ed;
                    border-radius:20px;
                    transition:width .3s;
                "></div>
            </div>

            ${steps.map((step, index) => `

                <div style="
                    display:flex;
                    align-items:center;
                    gap:10px;
                    margin-bottom:12px;
                    font-size:13px;
                    color:${index < currentStep
            ? "#059669"
            : index === currentStep
                ? "#2861ed"
                : "#94a3b8"
        };
                ">

                    <span style="
                        width:18px;
                        text-align:center;
                        flex-shrink:0;
                    ">
                        ${index < currentStep
            ? "✓"
            : index === currentStep
                ? "●"
                : "○"
        }
                    </span>

                    <span>${step}</span>

                </div>

            `).join("")}

            ${Number.isFinite(count) ? `
                <div style="
                    padding:10px;
                    border-radius:8px;
                    background:#f1f5f9;
                    font-size:12px;
                    color:#475569;
                ">
                    Оголошень: ${count}
                </div>
            ` : ""}

            <p style="
                margin-top:16px;
                font-size:11px;
                color:#94a3b8;
                text-align:center;
            ">
                Не закривайте сторінку до завершення операції.
            </p>

        </div>
    `;


    Swal.fire({

        title: pauseAction === "paused"
            ? "Призупинення партнерства"
            : pauseAction === "resumed"
                ? "Зняття паузи партнерства"
                : enabled
                    ? "Оновлення партнерства"
                    : "Розірвання партнерства",

        html: renderProgress(0),

        showConfirmButton: false,

        allowOutsideClick: false,

        allowEscapeKey: false,

        width: 460,

    });


    try {

        return await managePartnership({

            ...options,

            onProgress: (step, count) => {

                Swal.update({
                    html: renderProgress(
                        step,
                        count
                    ),
                });

            },

        });

    } finally {

        Swal.close();

    }

};