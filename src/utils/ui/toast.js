import Swal from "sweetalert2";

export const Toast = Swal.mixin({

    toast: true,

    position: "top-end",

    showConfirmButton: false,

    showCloseButton: true,

    timer: 3500,

    timerProgressBar: true,
    background: "rgb(var(--color-elevated))",
    color: "rgb(var(--color-primary))",
    customClass: {

        popup: "!rounded-xl !border !border-border !shadow-elevated",

        title: "!text-sm !font-medium !text-primary",

        htmlContainer: "!text-xs !text-tertiary",

    },

    didOpen: (toast) => {

        toast.addEventListener(
            "mouseenter",
            Swal.stopTimer
        );

        toast.addEventListener(
            "mouseleave",
            Swal.resumeTimer
        );

    },

});


export const showToast = ({
    icon = "success",
    title = "",
    text = "",
    timer,
    ...options
} = {}) => {

    return Toast.fire({

        icon,

        title,

        text,

        timer: timer ?? (
            icon === "error" ? 5000 : 3500
        ),

        ...options,

    });

};