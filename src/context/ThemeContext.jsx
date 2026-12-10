import {
    createContext,
    useState,
    useEffect,
    useLayoutEffect,
    useMemo,
    useCallback,
} from "react";

export const ThemeContext = createContext(null);

const STORAGE_KEY = "rboard-theme";

const DEFAULT_THEME = "light";

const VALID_THEMES = [
    "light",
    "dark",
    "system",
];

const MEDIA_QUERY = "(prefers-color-scheme: dark)";


/* =========================================
   ОТРИМАННЯ ЗБЕРЕЖЕНОЇ ТЕМИ
   ========================================= */

const getSavedTheme = () => {
    try {
        const savedTheme = localStorage.getItem(STORAGE_KEY);

        if (VALID_THEMES.includes(savedTheme)) {
            return savedTheme;
        }
    } catch {
        // localStorage може бути недоступним
    }

    return DEFAULT_THEME;
};


/* =========================================
   СИСТЕМНА ТЕМА
   ========================================= */

const getSystemTheme = () => {
    return window.matchMedia(MEDIA_QUERY).matches
        ? "dark"
        : "light";
};


/* =========================================
   THEME PROVIDER
   ========================================= */

export function ThemeProvider({ children }) {

    const [theme, setThemeState] = useState(getSavedTheme);

    const [systemTheme, setSystemTheme] =
        useState(getSystemTheme);


    /* Фактична активна тема */

    const resolvedTheme =
        theme === "system"
            ? systemTheme
            : theme;

    const isDark = resolvedTheme === "dark";


    /* =====================================
       ЗМІНА ТЕМИ
       ===================================== */

    const setTheme = useCallback((nextTheme) => {

        if (!VALID_THEMES.includes(nextTheme)) {
            return;
        }

        setThemeState(nextTheme);

        try {
            localStorage.setItem(
                STORAGE_KEY,
                nextTheme
            );
        } catch {
            // Тема працюватиме навіть без localStorage
        }

    }, []);


    /* Швидке перемикання світла / темна */

    const toggleTheme = useCallback(() => {

        setTheme(
            isDark ? "light" : "dark"
        );

    }, [isDark, setTheme]);


    /* =====================================
       ЗМІНА СИСТЕМНИХ НАЛАШТУВАНЬ
       ===================================== */

    useEffect(() => {

        const mediaQuery =
            window.matchMedia(MEDIA_QUERY);

        const handleChange = (event) => {
            setSystemTheme(
                event.matches ? "dark" : "light"
            );
        };

        mediaQuery.addEventListener(
            "change",
            handleChange
        );

        setSystemTheme(
            mediaQuery.matches ? "dark" : "light"
        );

        return () => {
            mediaQuery.removeEventListener(
                "change",
                handleChange
            );
        };

    }, []);


    /* =====================================
       СИНХРОНІЗАЦІЯ МІЖ ВКЛАДКАМИ
       ===================================== */

    useEffect(() => {

        const handleStorage = (event) => {

            if (
                event.key !== STORAGE_KEY &&
                event.key !== null
            ) {
                return;
            }

            setThemeState(getSavedTheme());

        };

        window.addEventListener(
            "storage",
            handleStorage
        );

        return () => {
            window.removeEventListener(
                "storage",
                handleStorage
            );
        };

    }, []);


    /* =====================================
       ЗАСТОСУВАННЯ ТЕМИ
       ===================================== */

    useLayoutEffect(() => {

        const root = document.documentElement;

        root.classList.toggle(
            "dark",
            isDark
        );

        root.dataset.theme = resolvedTheme;

    }, [resolvedTheme, isDark]);


    /* =====================================
       ЗНАЧЕННЯ КОНТЕКСТУ
       ===================================== */

    const value = useMemo(() => ({
        theme,
        resolvedTheme,
        systemTheme,
        isDark,
        setTheme,
        toggleTheme,
    }), [
        theme,
        resolvedTheme,
        systemTheme,
        isDark,
        setTheme,
        toggleTheme,
    ]);


    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}