
import {
    Globe,
    Link2,
    Plus,
    Trash2,
    MapPin,
    ChevronDown,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
    FaYoutube,
    FaFacebookF,
    FaLinkedinIn,
    FaTiktok,
    FaInstagram,
    FaTelegramPlane,
    FaWhatsapp,
    FaTwitter,
    FaPinterestP,
    FaTwitch,
    FaDiscord,
    FaGithub,
    FaRedditAlien,
} from "react-icons/fa";

import {
    MAX_ADDITIONAL_LINKS,
    parseAdditionalLink,
} from "../../../utils/listings/additionalLinks";

const LINK_ICONS = {
    youtube: FaYoutube,
    facebook: FaFacebookF,
    linkedin: FaLinkedinIn,
    tiktok: FaTiktok,
    instagram: FaInstagram,
    telegram: FaTelegramPlane,
    whatsapp: FaWhatsapp,
    twitter: FaTwitter,
    pinterest: FaPinterestP,
    twitch: FaTwitch,
    discord: FaDiscord,
    github: FaGithub,
    reddit: FaRedditAlien,
    maps: MapPin,
    website: Globe,
};

export default function ListingAdditionalLinks({
    value = [],
    onChange,
    disabled = false,
    error = "",
    defaultOpen = false,
}) {

    const [isOpen, setIsOpen] = useState(
        () => defaultOpen || value.some(
            (link) => link.trim()
        )
    );

    useEffect(() => {

        if (defaultOpen) {
            setIsOpen(true);
        }

    }, [defaultOpen]);

    useEffect(() => {
        if (error) {
            setIsOpen(true);
        }
    }, [error]);

    const handleAdd = () => {
        if (
            disabled ||
            value.length >= MAX_ADDITIONAL_LINKS
        ) {
            return;
        }

        onChange([...value, ""]);
    };

    const handleChange = (index, newValue) => {
        onChange(
            value.map((link, currentIndex) =>
                currentIndex === index
                    ? newValue
                    : link
            )
        );
    };

    const handleRemove = (index) => {
        onChange(
            value.filter(
                (_, currentIndex) =>
                    currentIndex !== index
            )
        );
    };

    const handleBlur = (index) => {
        const details = parseAdditionalLink(value[index]);

        if (
            details &&
            details.url !== value[index]
        ) {
            handleChange(index, details.url);
        }
    };

    const filledCount = value.filter(
        (link) => link.trim()
    ).length;


    return (
        <section className="rounded-xl border border-border bg-surface p-3 sm:rounded-2xl sm:p-5">

            {/* ЗАГОЛОВОК / ЗГОРТАННЯ */}
            <button
                type="button"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2 text-left sm:gap-3"
            >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent sm:h-10 sm:w-10 sm:rounded-xl">
                    <Link2 className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>

                <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-primary sm:text-base">
                        Додаткові посилання
                    </span>

                    <span className="mt-0.5 block text-[11px] text-tertiary sm:mt-1 sm:text-xs">
                        {filledCount > 0
                            ? `Додано: ${filledCount}/${MAX_ADDITIONAL_LINKS}`
                            : "Сайти, соцмережі та інші ресурси"}
                    </span>
                </span>

                <ChevronDown
                    className={`h-4 w-4 shrink-0 text-accent transition-transform duration-200 sm:h-5 sm:w-5 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {/* РОЗГОРНУТИЙ ВМІСТ */}
            {isOpen && (
                <div className="mt-3 border-t border-border pt-3 sm:mt-5 sm:pt-5">

                    <p className="mb-3 text-[11px] leading-4 text-tertiary sm:mb-4 sm:text-xs sm:leading-5">
                        До 5 посилань. Сервіс визначається автоматично.
                    </p>

                    {/* СПИСОК ПОСИЛАНЬ */}
                    {value.length > 0 && (
                        <div className="mx-auto max-w-2xl space-y-2">
                            {value.map((link, index) => {
                                const details =
                                    parseAdditionalLink(link);

                                const Icon = details
                                    ? LINK_ICONS[details.type] || Globe
                                    : Link2;

                                return (
                                    <div
                                        key={index}
                                        className="flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-muted p-1.5 transition hover:border-accent-border sm:gap-3 sm:rounded-xl sm:p-2"
                                    >
                                        {/* НОМЕР */}
                                        <span className="hidden w-5 shrink-0 text-center text-xs font-bold text-tertiary sm:block">
                                            {index + 1}.
                                        </span>

                                        {/* ІКОНКА СЕРВІСУ */}
                                        <div
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 ${details
                                                ? "bg-accent-soft text-accent"
                                                : "bg-surface text-tertiary"
                                                }`}
                                            title={
                                                details?.label ||
                                                "Посилання"
                                            }
                                        >
                                            <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                                        </div>

                                        {/* ПОЛЕ ПОСИЛАННЯ */}
                                        <input
                                            id={`additional-link-${index}`}
                                            type="url"
                                            inputMode="url"
                                            aria-label={`Посилання ${index + 1}`}
                                            value={link}
                                            onChange={(event) =>
                                                handleChange(
                                                    index,
                                                    event.target.value
                                                )
                                            }
                                            onBlur={() =>
                                                handleBlur(index)
                                            }
                                            disabled={disabled}
                                            maxLength={500}
                                            autoComplete="off"
                                            placeholder="https://example.com"
                                            className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-input px-2 text-[13px] text-primary outline-none transition placeholder:text-placeholder focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-60 sm:h-10 sm:px-3 sm:text-sm"
                                        />

                                        {/* ВИДАЛЕННЯ */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemove(index)
                                            }
                                            disabled={disabled}
                                            aria-label={`Видалити посилання ${index + 1}`}
                                            title="Видалити"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* КНОПКА ДОДАВАННЯ */}
                    {value.length < MAX_ADDITIONAL_LINKS && (
                        <div className="mt-3 flex justify-center sm:mt-4">
                            <button
                                type="button"
                                onClick={handleAdd}
                                disabled={disabled}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-3 py-2 text-xs font-semibold text-accent transition hover:border-accent hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
                            >
                                <Plus className="h-4 w-4 sm:h-[17px] sm:w-[17px]" />
                                Додати посилання
                            </button>
                        </div>
                    )}

                    {value.length === MAX_ADDITIONAL_LINKS && (
                        <p className="mt-4 text-center text-xs text-tertiary">
                            Досягнуто ліміту: 5 посилань.
                        </p>
                    )}

                    {error && (
                        <p
                            role="alert"
                            className="mt-3 text-center text-sm font-medium text-danger"
                        >
                            {error}
                        </p>
                    )}
                </div>
            )}
        </section>
    );

}
