import { useEffect, useRef, useState } from "react";

import { ImagePlus, X } from "lucide-react";

import {
    PROJECT_LIMITS,
    PROJECT_IMAGE_TYPES,
} from "../../../../utils/portfolio/portfolioProjectsConfig";

import {
    showPortfolioServicesToast as showToast,
} from "../../../../utils/portfolio/portfolioServicesStorage";


export default function PortfolioTestimonialAvatarPicker({
    value,
    onChange,
    saving = false,
}) {

    const inputRef = useRef(null);

    const [localPreview, setLocalPreview] = useState("");

    useEffect(() => {

        if (!value.imageFile) {
            setLocalPreview("");
            return;
        }

        const url = URL.createObjectURL(value.imageFile);

        setLocalPreview(url);

        return () => URL.revokeObjectURL(url);

    }, [value.imageFile]);


    const previewUrl = value.imageFile
        ? localPreview
        : value.imageUrl;


    const handleImageChange = (event) => {

        const file = event.target.files?.[0];

        event.target.value = "";

        if (!file) return;

        if (!PROJECT_IMAGE_TYPES.includes(file.type)) {

            showToast("warning", "Оберіть JPG, PNG або WebP");

            return;

        }

        if (file.size > PROJECT_LIMITS.imageSize) {

            showToast("warning", "Максимальний розмір фото — 10 МБ");

            return;

        }

        onChange("imageFile", file);

    };


    const removeImage = () => {

        onChange("imageFile", null);
        onChange("imageUrl", "");
        onChange("imagePublicId", "");

    };


    return (

        <div className="flex items-center gap-3">

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={saving}
                onChange={handleImageChange}
                className="hidden"
            />

            <button
                type="button"
                disabled={saving}
                onClick={() => inputRef.current?.click()}
                aria-label="Обрати фото клієнта"
                className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-accent-border bg-accent-soft text-accent transition hover:border-accent"
            >

                {previewUrl ? (

                    <img
                        src={previewUrl}
                        alt="Фото клієнта"
                        className="h-full w-full object-cover"
                    />

                ) : (

                    <ImagePlus
                        size={24}
                        strokeWidth={1.7}
                    />

                )}

            </button>


            <div className="min-w-0 flex-1">

                <button
                    type="button"
                    disabled={saving}
                    onClick={() => inputRef.current?.click()}
                    className="text-sm font-semibold text-accent hover:underline"
                >

                    {previewUrl
                        ? "Замінити фото"
                        : "Додати фото клієнта"}

                </button>

                <p className="mt-1 text-xs text-tertiary">

                    Необов'язково

                </p>

            </div>


            {previewUrl && (

                <button
                    type="button"
                    disabled={saving}
                    onClick={removeImage}
                    aria-label="Видалити фото"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-tertiary transition hover:bg-danger-soft hover:text-danger"
                >

                    <X size={17} />

                </button>

            )}

        </div>

    );
}