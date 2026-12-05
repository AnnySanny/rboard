import FieldError from "./FieldError";

export default function FormField({

    name,

    label,

    htmlFor,

    required = false,

    optional = false,

    error,

    errorId,

    hint,

    children,

    className = "",

}) {

    return (

        <div
            data-validation-field={name}
            className={`min-w-0 ${className}`}
        >

            {/* НАЗВА ПОЛЯ */}

            {label && (

                <label
                    htmlFor={htmlFor}
                    className="mb-2 flex flex-wrap items-center gap-1 text-sm font-medium text-slate-700"
                >

                    <span>

                        {label}

                    </span>

                    {required && (

                        <span className="text-red-500">

                            *

                        </span>

                    )}

                    {!required && optional && (

                        <span className="text-xs font-normal text-slate-400">

                            (необов'язково)

                        </span>

                    )}

                </label>

            )}


            {/* ПОЛЕ */}

            {children}


            {/* ПОМИЛКА */}

            <FieldError
                id={errorId}
                error={error}
            />


            {/* ДОДАТКОВА ПІДКАЗКА */}

            {!error && hint && (

                <p className="mt-1.5 text-xs leading-5 text-slate-400">

                    {hint}

                </p>

            )}

        </div>

    );

}