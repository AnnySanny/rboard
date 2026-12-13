import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const isHomeRoute = (pathname) =>
    pathname === "/" ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/listing/");

export default function ScrollToTop() {
    const { pathname } = useLocation();
    const previousPathRef = useRef(pathname);

    useLayoutEffect(() => {
        const previousPath = previousPathRef.current;

        previousPathRef.current = pathname;

        if (previousPath === pathname) return;

        // Зберігаємо позицію всередині головної сторінки
        if (
            isHomeRoute(previousPath) &&
            isHomeRoute(pathname)
        ) {
            return;
        }

        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant",
        });
    }, [pathname]);

    return null;
}