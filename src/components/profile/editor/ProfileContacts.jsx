
import {
  Instagram,
  Facebook,
  Phone,
} from "lucide-react";
import Swal from "sweetalert2";
import {
  FaTelegramPlane,
  FaViber,
  FaWhatsapp,
  FaTiktok,
} from "react-icons/fa";

// Контакти, які не є номерами телефону.
const SOCIAL_CONTACTS = [
  {
    key: "telegram",
    label: "Telegram",
    Icon: FaTelegramPlane,
    iconStyle: "bg-sky-50 text-sky-500 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/30",
    hoverStyle: "hover:border-sky-300 hover:bg-sky-50 dark:hover:border-sky-400/40 dark:hover:bg-sky-400/10",
  },
  {
    key: "instagram",
    label: "Instagram",
    Icon: Instagram,
    iconStyle: "bg-pink-50 text-pink-600 ring-pink-200 dark:bg-pink-400/10 dark:text-pink-400 dark:ring-pink-400/30",
    hoverStyle: "hover:border-pink-300 hover:bg-pink-50 dark:hover:border-pink-400/40 dark:hover:bg-pink-400/10",
  },
  {
    key: "facebook",
    label: "Facebook",
    Icon: Facebook,
    iconStyle: "bg-blue-50 text-accent ring-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30",
    hoverStyle: "hover:border-blue-300 hover:bg-blue-50 dark:hover:border-blue-400/40 dark:hover:bg-blue-400/10",
  },
  {
    key: "tiktok",
    label: "TikTok",
    Icon: FaTiktok,
    iconStyle: "bg-slate-100 text-primary ring-slate-300 dark:bg-muted dark:ring-border-strong",
    hoverStyle: "hover:border-slate-400 hover:bg-slate-50 dark:hover:border-border-strong dark:hover:bg-hover",
  },
];

const MESSENGERS = [
  {
    key: "viber",
    label: "Viber",
    Icon: FaViber,
    iconStyle: "bg-violet-50 text-violet-600 ring-violet-200 dark:bg-violet-400/10 dark:text-violet-400 dark:ring-violet-400/30",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    Icon: FaWhatsapp,
    iconStyle: "bg-green-50 text-green-600 ring-green-200 dark:bg-green-400/10 dark:text-green-400 dark:ring-green-400/30",
  },
];

// Приводимо номери до одного формату для порівняння.
const normalizePhone = (value) => {
  const digits = String(value || "").replace(/\D/g, "");

  if (digits.length === 10) {
    return `380${digits.slice(1)}`;
  }

  if (digits.length === 12 && digits.startsWith("380")) {
    return digits;
  }

  return digits;
};

const formatPhone = (number) => {
  if (number.startsWith("380") && number.length === 12) {
    return `+${number}`;
  }

  return `+${number}`;
};

const socialHref = (key, rawValue) => {
  const value = rawValue.trim();

  if (key === "telegram") {
    if (/^@[a-zA-Z0-9_]{5,32}$/.test(value)) {
      return `https://t.me/${value.slice(1)}`;
    }

    if (/^https:\/\/(t\.me|telegram\.me)\//i.test(value)) {
      return value;
    }

    return null;
  }

  const domains = {
    instagram: ["instagram.com"],
    facebook: ["facebook.com", "fb.com", "fb.me"],
    tiktok: ["tiktok.com"],
  };

  try {
    const url = new URL(value);

    const validDomain = domains[key]?.some(
      (domain) =>
        url.hostname === domain ||
        url.hostname.endsWith(`.${domain}`)
    );

    return url.protocol === "https:" && validDomain
      ? url.href
      : null;
  } catch {
    return null;
  }
};

export default function ProfileContacts({
  profile,
  children,
}) {
  const contacts = profile.additionalContacts || {};
  const phone = profile.phone || "";

  const phoneContacts = [
    {
      key: "phone",
      label: "Телефон",
      Icon: Phone,
      iconStyle: "bg-accent-soft text-accent ring-accent-border dark:bg-accent/10 dark:ring-accent/30",
      value: phone,
    },

    ...MESSENGERS.map((item) => ({
      ...item,
      value: contacts[item.key],
    })),
  ]
    .map((item) => ({
      ...item,
      number: normalizePhone(item.value),
    }))
    .filter(
      (item) =>
        item.number.length >= 10 &&
        item.number.length <= 15
    );

  const availableSocials = SOCIAL_CONTACTS.map((item) => ({
    ...item,
    href:
      typeof contacts[item.key] === "string"
        ? socialHref(item.key, contacts[item.key])
        : null,
  })).filter((item) => item.href);

  if (
    phoneContacts.length === 0 &&
    availableSocials.length === 0 &&
    !children
  ) {
    return null;
  }

  const handleCopyPhone = async (number) => {
    try {
      await navigator.clipboard.writeText(formatPhone(number));

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Номер телефону скопійовано",
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",
      });
    } catch (error) {
      console.error("Помилка копіювання номера:", error);

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "error",
        title: "Не вдалося скопіювати номер",
        showConfirmButton: false,
        timer: 2500,
        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",
      });
    }
  };

  return (
    <section className="mt-4 border-t border-border pt-4">

      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start sm:gap-2">

        {(phoneContacts.length > 0 || availableSocials.length > 0) && (
          <div className="flex w-full flex-wrap items-center justify-center gap-2.5 max-[360px]:gap-1.5 sm:w-auto sm:justify-start sm:gap-3">

            {/* Телефон, Viber та WhatsApp */}
            {phoneContacts.map(({
              key,
              label,
              Icon,
              iconStyle,
              number,
            }) => (
              <button
                key={key}
                type="button"
                onClick={() => handleCopyPhone(number)}
                title={`Скопіювати номер — ${label}`}
                aria-label={`Скопіювати номер — ${label}`}
                className={`flex h-9 w-9 max-[360px]:h-8 max-[360px]:w-8 shrink-0 items-center justify-center rounded-xl ring-1 transition duration-200 hover:-translate-y-0.5 hover:brightness-95 active:scale-95 sm:h-9 sm:w-9 sm:rounded-lg ${iconStyle}`}
              >
                <Icon className="h-[18px] w-[18px] max-[360px]:h-4 max-[360px]:w-4" />
              </button>
            ))}

            {/* Соціальні мережі */}
            {availableSocials.map(({
              key,
              label,
              Icon,
              iconStyle,
              href,
            }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={label}
                aria-label={label}
                className={`flex h-9 w-9 max-[360px]:h-8 max-[360px]:w-8 shrink-0 items-center justify-center rounded-xl ring-1 transition duration-200 hover:-translate-y-0.5 hover:brightness-95 active:scale-95 sm:h-9 sm:w-9 sm:rounded-lg ${iconStyle}`}
              >
                <Icon className="h-[18px] w-[18px] max-[360px]:h-4 max-[360px]:w-4" />
              </a>
            ))}

          </div>
        )}
        {children && (
          <div className="w-full sm:ml-auto sm:w-auto">
            {children}
          </div>
        )}
      </div>

    </section>
  );


}
