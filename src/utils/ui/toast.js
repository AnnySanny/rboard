import Swal from "sweetalert2";

export const Toast = Swal.mixin({

    toast: true,

    position: "top-end",

    showConfirmButton: false,

    showCloseButton: true,

    timer: 3500,

    timerProgressBar: true,

    customClass: {

        popup: "!rounded-xl !border !border-slate-200 !shadow-lg",

        title: "!text-sm !font-medium !text-slate-800",

        htmlContainer: "!text-xs !text-slate-500",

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