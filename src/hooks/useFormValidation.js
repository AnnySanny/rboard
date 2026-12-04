import {
    useEffect,
    useId,
    useRef,
    useState,
} from "react";

import {
    showToast,
} from "../utils/ui/toast";


// =====================================
// БАЗОВІ СТИЛІ ПОЛІВ
// =====================================

const BASE_INPUT_CLASS =
    "w-full min-w-0 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4";

const NORMAL_INPUT_CLASS =
    "border-slate-200 focus:border-blue-500 focus:ring-blue-100";

const ERROR_INPUT_CLASS =
    "border-red-400 focus:border-red-500 focus:ring-red-100";


// =====================================
// ХУК ВАЛІДАЦІЇ
// =====================================

export default function useFormValidation() {

    const [errors, setErrors] = useState({});

    const [scrollRequest, setScrollRequest] =
        useState(null);

    const formRef = useRef(null);

    const formId = useId();


    // =====================================
    // ОЧИЩЕННЯ ОКРЕМОЇ ПОМИЛКИ
    // =====================================

    const clearError = (...fieldNames) => {

        setErrors((previous) => {

            const nextErrors = {
                ...previous,
            };

            fieldNames.forEach((fieldName) => {

                delete nextErrors[fieldName];

            });

            delete nextErrors.form;

            return nextErrors;

        });

    };


    // =====================================
    // ОЧИЩЕННЯ ВСІХ ПОМИЛОК
    // =====================================

    const resetErrors = () => {

        setErrors({});

        setScrollRequest(null);

    };


    // =====================================
    // СТИЛІ ПОЛЯ
    // =====================================

    const inputClass = (
        fieldName,
        baseClass = BASE_INPUT_CLASS
    ) => {

        return `${baseClass} ${
            errors[fieldName]
                ? ERROR_INPUT_CLASS
                : NORMAL_INPUT_CLASS
        }`;

    };


    // =====================================
    // ІДЕНТИФІКАТОРИ ПОЛІВ
    // =====================================

    const fieldId = (fieldName) => {

        return `${formId}-${fieldName}`;

    };


    const errorId = (fieldName) => {

        return `${fieldId(fieldName)}-error`;

    };


    // =====================================
    // ДОДАТКОВІ ПАРАМЕТРИ ПОЛЯ
    // =====================================

    const getFieldProps = (fieldName) => ({

        id: fieldId(fieldName),

        "data-validation-field": fieldName,

        "aria-invalid": Boolean(
            errors[fieldName]
        ),

        "aria-describedby": errors[fieldName]
            ? errorId(fieldName)
            : undefined,

    });


    // =====================================
    // ПРОКРУЧУВАННЯ ДО ПЕРШОЇ ПОМИЛКИ
    // =====================================

    useEffect(() => {

        if (!scrollRequest) return;

        const form = formRef.current;

        if (!form) return;

        const fields = Array.from(

            form.querySelectorAll(
                "[data-validation-field]"
            )

        );

        const firstInvalidField = fields.find(
            (element) => {

                const fieldName =
                    element.dataset.validationField;

                return (
                    scrollRequest[fieldName] &&
                    element.getClientRects().length > 0
                );

            }
        );

        if (!firstInvalidField) return;


        const focusSelector =
            "input:not([disabled]):not([type='hidden']), textarea:not([disabled]), select:not([disabled]), button:not([disabled])";


        const focusElement =
            firstInvalidField.matches(focusSelector)
                ? firstInvalidField
                : firstInvalidField.querySelector(
                    focusSelector
                );


        const reducedMotion =
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches;


        focusElement?.focus({
            preventScroll: true,
        });


        firstInvalidField.scrollIntoView({

            behavior: reducedMotion
                ? "auto"
                : "smooth",

            block: "center",

        });

    }, [scrollRequest]);


    // =====================================
    // ПЕРЕВІРКА ФОРМИ
    // =====================================

    const validate = (
        newErrors = {},
        {
            notify = true,
            scroll = true,
        } = {}
    ) => {

        const normalizedErrors = Object.fromEntries(

            Object.entries(newErrors).filter(
                ([, message]) =>
                    typeof message === "string" &&
                    message.trim() !== ""
            )

        );

        setErrors(normalizedErrors);

        const errorCount =
            Object.keys(normalizedErrors).length;


        if (errorCount === 0) {

            setScrollRequest(null);

            return true;

        }


        if (notify) {

            showToast({

                icon: "warning",

                title: "Перевірте форму",

                text:
                    normalizedErrors.form ||
                    "Виправте помилки у виділених полях.",

                timer: 4000,

            });

        }


        setScrollRequest(
            scroll ? normalizedErrors : null
        );

        return false;

    };


    // =====================================
    // ДОСТУПНІ МЕТОДИ
    // =====================================

    return {

        formRef,

        errors,

        setErrors,

        validate,

        clearError,

        resetErrors,

        inputClass,

        fieldId,

        errorId,

        getFieldProps,

        hasErrors:
            Object.values(errors).some(Boolean),

    };

}