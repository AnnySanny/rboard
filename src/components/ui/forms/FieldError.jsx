import { AlertCircle } from "lucide-react";

export default function FieldError({
    error,
    id,
    className = "",
}) {

    if (!error) return null;

    return (

        <p
            id={id}
            className={`mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-red-600 ${className}`}
        >

            <AlertCircle
                size={14}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
            />

            <span className="min-w-0">

                {error}

            </span>

        </p>

    );

}