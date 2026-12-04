import Swal from "sweetalert2";

import {
    doc,
    getDocFromServer,
    runTransaction,
    serverTimestamp,
} from "firebase/firestore";

import { db } from "../../../firebase";

import {
    PARTNER_FEATURES,
    PARTNER_PAYMENT_TYPES,
    getPartnerPaymentType,
} from "../../../utils/partners/adminPartnerUtils";


export const openPartnerSettingsModal = async (partner) => {

    const partnerRef = doc(
        db,
        "partners",
        partner.id
    );

    // Отримуємо актуальні налаштування

    const snapshot = await getDocFromServer(
        partnerRef
    );

    if (!snapshot.exists()) {
        throw new Error("Партнера не знайдено.");
    }

    const data = snapshot.data();

    const paymentType =
        getPartnerPaymentType(data);

    const services =
        data.services || {};


    const result = await Swal.fire({

        title: "Налаштування партнерства",

        width: 520,

        html: `

            <div class="space-y-5 text-left">

                <div>

                    <label
                        for="partner-payment-type"
                        class="mb-2 block text-sm font-medium text-slate-700"
                    >
                        Умови співпраці
                    </label>

                    <select
                        id="partner-payment-type"
                        class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-400"
                    >

                        ${PARTNER_PAYMENT_TYPES.map((item) => `
                            <option
                                value="${item.value}"
                                ${paymentType === item.value
                                    ? "selected"
                                    : ""}
                            >
                                ${item.label}
                            </option>
                        `).join("")}

                    </select>

                </div>


                <div class="border-t border-slate-100 pt-4">

                    <p class="mb-3 text-sm font-medium text-slate-700">
                        Додаткові послуги
                    </p>

                    <div class="space-y-2">

                        ${PARTNER_FEATURES.map((item) => `

                            <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3 transition hover:bg-slate-50">

                                <span class="text-sm text-slate-700">
                                    ${item.label}
                                </span>

                                <div class="relative shrink-0">

                                    <input
                                        type="checkbox"
                                        id="partner-service-${item.key}"
                                        class="peer sr-only"
                                        ${services[item.key] === true
                                            ? "checked"
                                            : ""}
                                    />

                                    <div class="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-[#2861ed] peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400">
                                    </div>

                                    <div class="pointer-events-none absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5">
                                    </div>

                                </div>

                            </label>

                        `).join("")}

                    </div>

                </div>

                <p class="text-xs leading-5 text-slate-400">
                    Підключені послуги будуть доступні
                    в особистому кабінеті партнера.
                </p>

            </div>

        `,

        showCancelButton: true,

        confirmButtonText: "Зберегти",

        cancelButtonText: "Скасувати",

        confirmButtonColor: "#2861ed",

        cancelButtonColor: "#64748b",

        reverseButtons: true,

        showLoaderOnConfirm: true,

        allowOutsideClick: () => !Swal.isLoading(),

        allowEscapeKey: () => !Swal.isLoading(),


        preConfirm: async () => {

            try {

                const popup = Swal.getPopup();

                const selectedPayment =
                    popup.querySelector(
                        "#partner-payment-type"
                    ).value;

                if (
                    !PARTNER_PAYMENT_TYPES.some(
                        (item) =>
                            item.value === selectedPayment
                    )
                ) {
                    throw new Error(
                        "Некоректні умови співпраці."
                    );
                }

                const selectedServices =
                    Object.fromEntries(

                        PARTNER_FEATURES.map((item) => [

                            item.key,

                            popup.querySelector(
                                `#partner-service-${item.key}`
                            ).checked,

                        ])

                    );


                await runTransaction(
                    db,
                    async (transaction) => {

                        const currentSnapshot =
                            await transaction.get(partnerRef);

                        if (!currentSnapshot.exists()) {
                            throw new Error(
                                "Партнера не знайдено."
                            );
                        }

                        const currentPartner =
                            currentSnapshot.data();

                        if (currentPartner.partnershipOperation) {
                            throw new Error(
                                "Зараз виконується інша операція з партнерством."
                            );
                        }

                        const settingsChanged =
                            currentPartner.partnership?.paymentType !==
                                data.partnership?.paymentType ||
                            PARTNER_FEATURES.some(
                                ({ key }) =>
                                    (currentPartner.services?.[key] === true) !==
                                    (services[key] === true)
                            );

                        if (settingsChanged) {
                            throw new Error(
                                "Налаштування вже змінилися. Закрийте та відкрийте вікно повторно."
                            );
                        }

                        transaction.update(
                            partnerRef,
                            {
                                "services.analytics":
                                    selectedServices.analytics,

                                "services.recommendations":
                                    selectedServices.recommendations,

                                "services.administration":
                                    selectedServices.administration,

                                "partnership.paymentType":
                                    selectedPayment,

                                updatedAt:
                                    serverTimestamp(),
                            }
                        );

                    }
                );


                return {
                    services: selectedServices,
                    paymentType: selectedPayment,
                };

            } catch (error) {

                Swal.showValidationMessage(
                    error.message ||
                    "Не вдалося зберегти налаштування."
                );

                return false;

            }

        },

    });


    return result.isConfirmed
        ? result.value
        : null;

};