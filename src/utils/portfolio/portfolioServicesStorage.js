import Swal from "sweetalert2";

import {
    SERVICE_LIMITS,
    SERVICE_LAYOUTS,
    createPortfolioServices,
} from "./portfolioServicesConfig";

import {
    getServiceIconOption,
} from "./portfolioServiceIcons";

import {
    getServiceIconColor,
} from "./portfolioServiceColors";

/* Ключ чернетки */

const getDraftKey = (uid) =>
    `rboard:portfolio:services:draft:${uid}`;


/* Нормалізація даних */

export const normalizePortfolioServices = (data) => {

    const defaults = createPortfolioServices();

    const validLayout = SERVICE_LAYOUTS.some(
        (layout) => layout.value === data?.layout
    );

    const items = Array.isArray(data?.items)
        ? data.items
            .filter((item) =>
                item &&
                typeof item.id === "string" &&
                item.id.length > 0
            )
            .slice(0, SERVICE_LIMITS.maxItems)
            .map((item) => ({

                id: item.id,

                name:
                    typeof item.name === "string"
                        ? item.name.slice(0, SERVICE_LIMITS.name)
                        : "",

                description:
                    typeof item.description === "string"
                        ? item.description.slice(
                            0,
                            SERVICE_LIMITS.description
                        )
                        : "",

                icon:
                    getServiceIconOption(item.icon)?.value ||
                    "",

                iconColor:
                    getServiceIconColor(item.iconColor).value,

                visible: item.visible !== false,

            }))
        : [];

    return {

        title:
            typeof data?.title === "string"
                ? data.title.slice(0, SERVICE_LIMITS.title)
                : defaults.title,

        layout: validLayout
            ? data.layout
            : defaults.layout,

        defaultIconColor:
            getServiceIconColor(data?.defaultIconColor).value,

        items,

    };
};


/* Завантаження чернетки */

export const readPortfolioServicesDraft = (uid) => {

    if (!uid) return null;

    try {

        const raw = localStorage.getItem(
            getDraftKey(uid)
        );

        if (!raw) return null;

        const parsed = JSON.parse(raw);

        if (
            !parsed?.data ||
            !Number.isInteger(parsed.baseRevision) ||
            parsed.baseRevision < 0
        ) {
            return null;
        }

        return {
            data: normalizePortfolioServices(parsed.data),
            baseRevision: parsed.baseRevision,
        };

    } catch (error) {

        console.warn(
            "Не вдалося відновити чернетку:",
            error
        );

        return null;

    }
};


/* Збереження чернетки */

export const writePortfolioServicesDraft = (
    uid,
    data,
    baseRevision
) => {

    if (!uid) return false;

    try {

        localStorage.setItem(
            getDraftKey(uid),
            JSON.stringify({
                data,
                baseRevision,
                updatedAt: Date.now(),
            })
        );

        return true;

    } catch (error) {

        console.warn(
            "Не вдалося зберегти чернетку:",
            error
        );

        return false;

    }
};


/* Видалення чернетки */

export const clearPortfolioServicesDraft = (uid) => {

    if (!uid) return false;

    try {

        localStorage.removeItem(
            getDraftKey(uid)
        );

        return true;

    } catch (error) {

        console.warn(
            "Не вдалося очистити чернетку:",
            error
        );

        return false;

    }
};


/* SweetAlert Toast */

export const showPortfolioServicesToast = (
    icon,
    title
) => {

    return Swal.fire({

        toast: true,
        position: "top-end",

        icon,
        title,

        showConfirmButton: false,

        timer: icon === "error" ? 3500 : 2200,
        timerProgressBar: true,

        background: "rgb(var(--color-elevated))",
        color: "rgb(var(--color-primary))",

    });

};