import {
    AtSign,
    Facebook,
    Instagram,
    Mail,
    Phone,
} from "lucide-react";

import {
    FaTelegramPlane,
    FaViber,
    FaWhatsapp,
} from "react-icons/fa";

import {
    CONTACT_TYPES,
    detectContactType,
    getContactLabel,
} from "../../../utils/listings/contactUtils";

const getContactIcon = (type) => {
    switch (type) {
        case CONTACT_TYPES.PHONE:
            return Phone;

        case CONTACT_TYPES.EMAIL:
            return Mail;

        case CONTACT_TYPES.TELEGRAM:
            return FaTelegramPlane;

        case CONTACT_TYPES.INSTAGRAM:
            return Instagram;

        case CONTACT_TYPES.FACEBOOK:
            return Facebook;

        case CONTACT_TYPES.WHATSAPP:
            return FaWhatsapp;

        case CONTACT_TYPES.VIBER:
            return FaViber;

        default:
            return AtSign;
    }
};

export default function GuestContactInput({
    value,
    onChange,
    error,
    disabled = false,
}) {
    const hasValue = Boolean(value?.trim());

    const contactType = hasValue
        ? detectContactType(value)
        : null;

    const ContactIcon = contactType
        ? getContactIcon(contactType)
        : null;

    const contactLabel = contactType
        ? getContactLabel(contactType)
        : null;

    const recognized =
        contactType &&
        contactType !== CONTACT_TYPES.OTHER;

    return (
        <div>
            <div className="mb-2 flex items-center justify-between gap-3">
                <label
                    htmlFor="guestContact"
                    className="block text-sm font-semibold text-secondary"
                >
                    Зв’язок із вами{" "}
                    <span className="text-danger">
                        *
                    </span>
                </label>

                {hasValue && ContactIcon && (
                    <div
                        className={`flex items-center gap-1.5 text-xs font-semibold ${recognized
                            ? "text-accent"
                            : "text-tertiary"
                            }`}
                    >
                        <span
                            className={`flex h-6 w-6 items-center justify-center rounded-lg ${recognized
                                ? "bg-accent-soft text-accent"
                                : "bg-muted text-tertiary"
                                }`}
                        >
                            <ContactIcon size={14} />
                        </span>

                        <span>
                            {contactLabel}
                        </span>
                    </div>
                )}
            </div>

            <input
                id="guestContact"
                type="text"
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                disabled={disabled}
                placeholder="Телефон, Електрона пошта, Telegram, Instagram, Facebook, WhatsApp або Viber"
                autoComplete="off"
                inputMode="text"
                maxLength={250}
                className={`w-full rounded-xl border bg-input px-4 py-3 text-sm text-primary outline-none transition placeholder:text-placeholder focus:ring-4 ${error
                    ? "border-danger/60 focus:border-danger focus:ring-danger/15"
                    : "border-border focus:border-accent focus:ring-accent/20"
                    } disabled:cursor-not-allowed disabled:bg-muted`}
            />

            {error && (
                <p className="mt-1.5 text-sm text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}