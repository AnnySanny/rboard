import { useEffect } from "react";
import { useLocation, matchPath } from "react-router-dom";
import { applySEO } from "../../hooks/useListingSEO";

const SITE_URL = "https://rboard.netlify.app";

const publicPages = {
    "/about": {
        title: "Про RBoard — дошка оголошень Рахова | RBoard",
        description:
            "Дізнайтеся більше про RBoard, місцеву дошку оголошень для мешканців Рахова та Рахівського району.",
    },

    "/contacts": {
        title: "Контакти та зворотний зв’язок | RBoard",
        description:
            "Зв’яжіться з адміністрацією RBoard, надішліть пропозицію або повідомте про проблему.",
    },

    "/rules": {
        title: "Правила розміщення оголошень | RBoard",
        description:
            "Правила користування дошкою оголошень RBoard та вимоги до публікації оголошень.",
    },

    "/partners": {
        title: "Партнерство та співпраця | RBoard",
        description:
            "Можливості співпраці з RBoard для місцевого бізнесу, підприємців та організацій.",
    },

    "/help": {
        title: "Допомога та відповіді на запитання | RBoard",
        description:
            "Дізнайтеся, як створювати оголошення, керувати профілем та користуватися можливостями RBoard.",
    },

    "/fundraisers": {
        title: "Благодійні збори та допомога | RBoard",
        description:
            "Актуальні благодійні збори та ініціативи підтримки на RBoard.",
    },
};

const PageSEO = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        // Ці маршрути вже обробляє useListingSEO
        if (
            matchPath("/", pathname) ||
            matchPath("/listing/:listingId", pathname) ||
            matchPath("/category/:categorySlug", pathname)
        ) {
            return;
        }

        const normalizedPath =
            pathname.replace(/\/+$/, "").toLowerCase();

        const page = publicPages[normalizedPath];

        if (page) {
            applySEO({
                ...page,
                url: `${SITE_URL}${normalizedPath}`,
            });

            return;
        }

        // Службові та інші сторінки
        applySEO({
            robots: "noindex, follow",
        });
    }, [pathname]);

    return null;
};

export default PageSEO;