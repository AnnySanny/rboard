/** @type {import('tailwindcss').Config} */

const themeColor = (name) =>
    `rgb(var(--color-${name}) / <alpha-value>)`;

module.exports = {
    darkMode: "class",

    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
    ],

    theme: {
        extend: {
            colors: {
                // Поверхні
                page: themeColor("page"),
                surface: themeColor("surface"),
                elevated: themeColor("elevated"),
                muted: themeColor("muted"),
                input: themeColor("input"),
                hover: themeColor("hover"),

                // Текст
                primary: themeColor("primary"),
                secondary: themeColor("secondary"),
                tertiary: themeColor("tertiary"),
                placeholder: themeColor("placeholder"),

                // Межі
                border: {
                    DEFAULT: themeColor("border"),
                    strong: themeColor("border-strong"),
                },

                // Фірмові кольори
                brand: {
                    DEFAULT: themeColor("brand"),
                    hover: themeColor("brand-hover"),
                },

                "on-brand": themeColor("on-brand"),

                // Акценти
                accent: {
                    DEFAULT: themeColor("accent"),
                    soft: themeColor("accent-soft"),
                    border: themeColor("accent-border"),
                },

                // Успішна дія
                success: {
                    DEFAULT: themeColor("success"),
                    soft: themeColor("success-soft"),
                    border: themeColor("success-border"),
                },

                // Попередження
                warning: {
                    DEFAULT: themeColor("warning"),
                    soft: themeColor("warning-soft"),
                    border: themeColor("warning-border"),
                },

                // Помилка
                danger: {
                    DEFAULT: themeColor("danger"),
                    soft: themeColor("danger-soft"),
                    border: themeColor("danger-border"),
                },

                // Затемнення
                overlay: themeColor("overlay"),
            },

            boxShadow: {
                card: "var(--shadow-card)",
                elevated: "var(--shadow-elevated)",
            },
        },
    },

    plugins: [],
};