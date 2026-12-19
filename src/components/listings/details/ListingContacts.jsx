
import { Fragment, useState } from "react";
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
            "bg-pink-50 text-pink-600 ring-1 ring-pink-200 dark:bg-pink-400/10 dark:text-pink-400 dark:ring-pink-400/30",
        borderActive:
            "border-pink-200 shadow-card dark:border-pink-400/30",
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
            "bg-sky-50 text-sky-500 ring-1 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/30",
        borderActive:
            "border-sky-200 shadow-card dark:border-sky-400/30",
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
            "bg-violet-50 text-violet-600 ring-1 ring-violet-200 dark:bg-violet-400/10 dark:text-violet-400 dark:ring-violet-400/30",
        borderActive:
            "border-violet-200 shadow-card dark:border-violet-400/30",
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
            "bg-green-50 text-green-600 ring-1 ring-green-200 dark:bg-green-400/10 dark:text-green-400 dark:ring-green-400/30",
        borderActive:
            "border-green-200 shadow-card dark:border-green-400/30",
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
            "bg-blue-50 text-accent ring-1 ring-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30",
        borderActive:
            "border-blue-200 shadow-card dark:border-blue-400/30",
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
            "bg-muted text-primary ring-1 ring-border-strong",
        borderActive:
            "border-border-strong shadow-card",
        checkboxColor: "accent-primary",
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
            className={`min-w-0 rounded-2xl border p-3 sm:p-5 
${variant === "partner"
                    ? "border-border bg-surface shadow-card"
                    : "border-accent-border bg-accent-soft/60 dark:bg-surface dark:border-border"
                }
                `}
        >
            <button
                type="button"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-expanded={isOpen}
                className="flex w-full min-w-0 items-center gap-2 text-left sm:gap-3"
            >
                <span className="flex h-9 w-9 shrink-0 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-surface text-accent dark:bg-accent/15">
                    <MessageCircle size={20} />
                </span>

                <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-primary sm:text-base">
                        Додатковий зв’язок із вами
                    </span>

                    <span className="mt-0.5 block text-[11px] leading-4 text-tertiary sm:mt-1 sm:text-xs sm:leading-5">
                        {activeCount > 0
                            ? `Додано способів зв’язку: ${activeCount}`
                            : "Telegram, Viber, WhatsApp та інші"}
                    </span>
                </span>

                <ChevronDown
                    size={20}
                    className={`shrink-0 text-accent transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {isOpen && (
                <div className="mt-5 border-t border-accent-border pt-4">


                    {/* Видимість основного номера */}
                    {showPhonePrivacy && (
                        <div
                            className={`
                    mt-5
                    rounded-2xl
                    border
                    bg-surface
                    transition
${hidePhone
                                    ? "border-danger/40 shadow-card"
                                    : "border-border"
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
                                    className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-border-strong sm:h-4 sm:w-4 accent-danger"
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
                                            ? "bg-danger-soft text-danger ring-1 ring-danger-border"
                                            : "bg-muted text-tertiary"
                                        }
                        `}
                                >
                                    <PhoneOff
                                        size={18}
                                        strokeWidth={2}
                                    />
                                </span>

                                <div className="min-w-0">
                                    <span className="block text-sm font-bold text-secondary">
                                        Не показувати номер телефону
                                    </span>
                                    <span className="mt-0.5 block text-xs leading-5 text-tertiary">
                                        Приховати основний номер
                                        телефону в цьому оголошенні
                                    </span>
                                </div>
                            </label>

                            {hidePhone && (
                                <div className="border-t border-accent-border px-4 py-3">
                                    <p className="text-xs leading-5 text-accent">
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
                    <div className="mt-3 grid grid-cols-2 items-start gap-2 sm:gap-3">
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
                                            className={`min-w-0 rounded-xl border bg-surface transition sm:rounded-2xl ${contactState.enabled ? "col-span-2 sm:col-span-1" : ""} ${contactState.enabled
                                                ? contact.borderActive
                                                : "border-border"
                                                }`}
                                        >
                                            <label
                                                className={`flex min-w-0 items-center gap-1 px-2 py-3 sm:gap-2 sm:p-4 ${disabled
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
                                                    className={`h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-border-strong sm:h-4 sm:w-4 ${contact.checkboxColor}`}
                                                />

                                                <span
                                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition sm:h-9 sm:w-9 sm:rounded-xl ${contactState.enabled
                                                        ? contact.iconActive
                                                        : "bg-muted text-tertiary"
                                                        }`}
                                                >
                                                    <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                                                        size={
                                                            18
                                                        }
                                                        strokeWidth={
                                                            2
                                                        }
                                                    />
                                                </span>

                                                <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-secondary min-[390px]:text-xs sm:text-sm sm:font-bold">
                                                    {
                                                        contact.label
                                                    }
                                                </span>
                                            </label>

                                            {contactState.enabled && (
                                                <div className="px-2.5 pb-3 sm:px-4 sm:pb-4">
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
                                                        className="w-full min-w-0 rounded-lg border border-border bg-input px-3 py-2.5 text-[13px] sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-4 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-muted disabled:text-tertiary"
                                                    />

                                                    <p className="mt-1.5 break-words text-[11px] leading-4 text-tertiary sm:mt-2 sm:text-xs sm:leading-5">
                                                        {
                                                            contact.hint
                                                        }
                                                    </p>
                                                </div>
                                            )}
                                        </div>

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