import { Sun, Moon } from "lucide-react";

import { useTheme } from "../../hooks/useTheme";

export default function ThemeSwitcher({
    mobile = false,
}) {

    const { isDark, toggleTheme } = useTheme();

    return (
        <button
            type="button"
            role="switch"
            aria-label="Темна тема"
            aria-checked={isDark}
            onClick={toggleTheme}
            title={
                isDark
                    ? "Увімкнути світлу тему"
                    : "Увімкнути темну тему"
            }
            className={`
                flex items-center transition
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-accent
                ${mobile
                    ? "w-full justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 hover:bg-muted"
                    : "shrink-0 rounded-full"
                }
            `}
        >

            {/* Текст тільки для мобільної версії */}

            {mobile && (
                <span className="flex flex-col items-start">

                    <span className="text-sm font-semibold text-primary">
                        Тема оформлення
                    </span>

                    <span className="text-xs text-secondary">
                        {isDark ? "Темна тема" : "Світла тема"}
                    </span>

                </span>
            )}


            {/* Перемикач */}

            <span
                aria-hidden="true"
                className={`
                    relative inline-flex h-8 w-14 shrink-0
                    items-center rounded-full border
                    p-[3px] transition-colors duration-300
${isDark
                        ? "border-accent-border bg-page"
                        : "border-accent-border bg-accent-soft"
                    }
                `}
            >

                <span
                    className={`
    flex h-6 w-6 items-center justify-center
    rounded-full shadow-card
    transition-all duration-300
    ${isDark
                            ? "translate-x-6 bg-accent-soft"
                            : "translate-x-0 bg-surface"
                        }
`}
                >

                    {isDark ? (
                        <Moon
                            size={14}
                            strokeWidth={2.2}
                            className="text-accent"
                        />
                    ) : (
                        <Sun
                            size={14}
                            strokeWidth={2.2}
                            className="text-accent"
                        />
                    )}
                </span>

            </span>

        </button>
    );
}