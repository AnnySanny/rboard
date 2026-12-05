
import { Fragment, useState } from "react";
import { useContest } from "../../../context/ContestContext";
import {
    Instagram,
    Facebook,
    PhoneOff,
    ChevronDown,
    MessageCircle,
} from "lucide-react";

import {
    FaTelegramPlane,
    FaViber,
    FaWhatsapp,
    FaTiktok,
} from "react-icons/fa";
const CONTACT_TYPES = [

    {
        key: "instagram",
        label: "Instagram",
        placeholder:
            "https://instagram.com/username",
        icon: Instagram,
        type: "url",
        inputMode: "url",
        hint: "Вкажіть посилання на профіль Instagram",
        iconActive:
            "bg-pink-50 text-pink-600 ring-1 ring-pink-200",
        borderActive:
            "border-pink-200 shadow-sm",
        checkboxColor: "accent-pink-600",
    },
    {
        key: "telegram",
        label: "Telegram",
        placeholder:
            "+380 XX XXX XX XX або https://t.me/username",
        icon: FaTelegramPlane,
        type: "text",
        inputMode: "text",
        hint: "Вкажіть номер телефону або посилання на профіль Telegram",
        iconActive:
            "bg-sky-50 text-sky-500 ring-1 ring-sky-200",
        borderActive:
            "border-sky-200 shadow-sm",
        checkboxColor: "accent-sky-500",
    },
    {
        key: "viber",
        label: "Viber",
        placeholder: "+380 XX XXX XX XX",
        icon: FaViber,
        type: "tel",
        inputMode: "tel",
        hint: "Вкажіть номер телефону, прив’язаний до Viber",
        iconActive:
            "bg-violet-50 text-violet-600 ring-1 ring-violet-200",
        borderActive:
            "border-violet-200 shadow-sm",
        checkboxColor: "accent-violet-600",
    },
    {
        key: "whatsapp",
        label: "WhatsApp",
        placeholder: "+380 XX XXX XX XX",
        icon: FaWhatsapp,
        type: "tel",
        inputMode: "tel",
        hint: "Вкажіть номер телефону, прив’язаний до WhatsApp",
        iconActive:
            "bg-green-50 text-green-600 ring-1 ring-green-200",
        borderActive:
            "border-green-200 shadow-sm",
        checkboxColor: "accent-green-600",
    },
    {
        key: "facebook",
        label: "Facebook",
        placeholder:
            "https://facebook.com/username",
        icon: Facebook,
        type: "url",
        inputMode: "url",
        hint: "Вкажіть посилання на профіль Facebook",
        iconActive:
            "bg-blue-50 text-blue-600 ring-1 ring-blue-200",
        borderActive:
            "border-blue-200 shadow-sm",
        checkboxColor: "accent-blue-600",
    },
    {
        key: "tiktok",
        label: "TikTok",
        placeholder:
            "https://www.tiktok.com/@username",
        icon: FaTiktok,
        type: "url",
        inputMode: "url",
        hint: "Вкажіть посилання на профіль TikTok",
        iconActive:
            "bg-slate-100 text-slate-950 ring-1 ring-slate-300",
        borderActive:
            "border-slate-300 shadow-sm",
        checkboxColor: "accent-slate-900",
    },
];
export default function ListingContacts({
    value,
    onChange,
    hidePhone = false,
    onHidePhoneChange,
    disabled = false,
    showPhonePrivacy = true,
    variant = "default",
}) {

    const {
        canCollectBoots,
        hasFound,
        claimItem,
        claimingBootId,
    } = useContest();
    const [isOpen, setIsOpen] = useState(() =>
        Boolean(hidePhone) ||
        Object.values(value || {}).some(
            (contact) =>
                contact?.enabled === true ||
                Boolean(contact?.value?.trim())
        )
    );

    const activeCount = Object.values(value || {}).filter(
        (contact) =>
            contact?.enabled === true &&
            Boolean(contact?.value?.trim())
    ).length;


    const handleToggle = (key) => {
        onChange({
            ...value,
            [key]: {
                ...value[key],
                enabled: !value[key].enabled,
            },
        });
    };

    const handleChange = (
        key,
        newValue
    ) => {
        onChange({
            ...value,
            [key]: {
                ...value[key],
                value: newValue,
            },
        });
    };




    return (
        <div
            className={`rounded-2xl border p-4 sm:p-5 ${variant === "partner"
                ? "border-slate-200 bg-white shadow-sm"
                : "border-blue-300 bg-blue-50"
                }`}
        >
            <button
                type="button"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 text-left"
            >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
                    <MessageCircle size={20} />
                </span>

                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-slate-900 sm:text-base">
                        Додатковий зв’язок із вами
                    </span>

                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                        {activeCount > 0
                            ? `Додано способів зв’язку: ${activeCount}`
                            : "Telegram, Viber, WhatsApp та інші"}
                    </span>
                </span>

                <ChevronDown
                    size={20}
                    className={`shrink-0 text-blue-600 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {isOpen && (
                <div className="mt-5 border-t border-blue-200 pt-4">


                    {/* Видимість основного номера */}
                    {showPhonePrivacy && (
                        <div
                            className={`
                    mt-5
                    rounded-2xl
                    border
                    bg-white
                    transition
                 ${hidePhone
                                    ? "border-red-300 shadow-sm"
                                    : "border-slate-200"
                                }
                `}
                        >
                            <label
                                className={`
        flex
        items-center
        gap-3
        p-4
        ${disabled
                                        ? "cursor-not-allowed opacity-60"
                                        : "cursor-pointer"
                                    }
    `}
                            >
                                <input
                                    type="checkbox"
                                    checked={hidePhone}
                                    onChange={(event) => {
                                        if (typeof onHidePhoneChange === "function") {
                                            onHidePhoneChange(event);
                                        }
                                    }}
                                    disabled={disabled}
                                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-red-500"
                                />

                                <span
                                    className={`
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            transition
${hidePhone
                                            ? "bg-red-50 text-red-500 ring-1 ring-red-200"
                                            : "bg-slate-100 text-slate-500"
                                        }
                        `}
                                >
                                    <PhoneOff
                                        size={18}
                                        strokeWidth={2}
                                    />
                                </span>

                                <div className="min-w-0">
                                    <span className="block text-sm font-bold text-slate-700">
                                        Не показувати номер телефону
                                    </span>
                                    <span className="mt-0.5 block text-xs leading-5 text-slate-400">
                                        Приховати основний номер
                                        телефону в цьому оголошенні
                                    </span>
                                </div>
                            </label>

                            {hidePhone && (
                                <div className="border-t border-blue-100 px-4 py-3">
                                    <p className="text-xs leading-5 text-blue-700">
                                        Рекомендуємо додати хоча б
                                        один додатковий спосіб
                                        зв’язку, щоб користувачі
                                        могли зв’язатися з вами.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                    {/* Додаткові контакти */}
                    <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">
                        {CONTACT_TYPES.map(
                            (contact) => {
                                const Icon =
                                    contact.icon;

                                const contactState =
                                    value[
                                    contact.key
                                    ];

                                return (
                                    <Fragment key={contact.key}>
                                        <div
                                            className={`rounded-2xl border bg-white transition ${contactState.enabled
                                                ? contact.borderActive
                                                : "border-slate-200"
                                                }`}
                                        >
                                            <label
                                                className={`flex items-center gap-3 p-4 ${disabled
                                                    ? "cursor-not-allowed opacity-60"
                                                    : "cursor-pointer"
                                                    }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        contactState.enabled
                                                    }
                                                    onChange={() =>
                                                        handleToggle(
                                                            contact.key
                                                        )
                                                    }
                                                    disabled={
                                                        disabled
                                                    }
                                                    className={`h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 ${contact.checkboxColor}`}
                                                />

                                                <span
                                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${contactState.enabled
                                                        ? contact.iconActive
                                                        : "bg-slate-100 text-slate-500"
                                                        }`}
                                                >
                                                    <Icon
                                                        size={
                                                            18
                                                        }
                                                        strokeWidth={
                                                            2
                                                        }
                                                    />
                                                </span>

                                                <span className="text-sm font-bold text-slate-700">
                                                    {
                                                        contact.label
                                                    }
                                                </span>
                                            </label>

                                            {contactState.enabled && (
                                                <div className="px-4 pb-4">
                                                    <input
                                                        type={
                                                            contact.type
                                                        }
                                                        inputMode={
                                                            contact.inputMode
                                                        }
                                                        value={
                                                            contactState.value
                                                        }
                                                        onChange={(
                                                            event
                                                        ) =>
                                                            handleChange(
                                                                contact.key,
                                                                event
                                                                    .target
                                                                    .value
                                                            )
                                                        }
                                                        placeholder={
                                                            contact.placeholder
                                                        }
                                                        disabled={
                                                            disabled
                                                        }
                                                        autoComplete="off"
                                                        maxLength={
                                                            250
                                                        }
                                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                                                    />

                                                    <p className="mt-2 text-xs leading-5 text-slate-400">
                                                        {
                                                            contact.hint
                                                        }
                                                    </p>
                                                </div>
                                                                      )}
                                    </div>

                                    {contact.key === "whatsapp" &&
                                        canCollectBoots &&
                                        !hasFound("w3p8k5n2v6") && (
                                            <div className="flex justify-center py-2 sm:col-span-2">
                                                <button
                                                    type="button"
                                                    disabled={Boolean(claimingBootId)}
                                                    onClick={() => claimItem("w3p8k5n2v6")}
                                                    aria-label="Забрати чобіток"
                                                    className="h-16 w-16 cursor-pointer transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-50 sm:h-20 sm:w-20"
                                                >
                                                    <img
                                                        src="/images/contest-boot.png"
                                                        alt=""
                                                        draggable={false}
                                                        className="h-full w-full object-contain drop-shadow-md"
                                                    />
                                                </button>
                                            </div>
                                        )}

                                </Fragment>
                                );
                            }
                        )}
                                    </div>
                </div>
            )}
                </div>
            );
}