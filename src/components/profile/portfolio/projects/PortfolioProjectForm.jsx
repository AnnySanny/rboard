import { useEffect, useRef, useState } from "react";

import { Check, X, ImagePlus } from "lucide-react";

import {
    PROJECT_LIMITS,
    PROJECT_IMAGE_TYPES,
} from "../../../../utils/portfolio/portfolioProjectsConfig";

import {
    showPortfolioServicesToast as showToast,
} from "../../../../utils/portfolio/portfolioServicesStorage";

const inputClass = `
    w-full min-w-0 rounded-xl border border-border
    bg-input px-3 py-2.5 text-sm text-primary
    outline-none transition placeholder:text-placeholder
    focus:border-accent focus:ring-2 focus:ring-accent/15
`;

export default function PortfolioProjectForm({
    value,
    onChange,
    onSave,
    onCancel,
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
        <form
            onSubmit={(event) => {
                event.preventDefault();
                onSave();
            }}
            className="space-y-3 rounded-2xl border border-accent-border bg-muted p-4"
        >

            <input
                type="text"
                value={value.name}
                onChange={(event) =>
                    onChange("name", event.target.value)
                }
                maxLength={PROJECT_LIMITS.name}
                placeholder="Назва проєкту"
                aria-label="Назва проєкту"
                className={inputClass}
                required
                disabled={saving}
            />

            <input
                type="text"
                inputMode="url"
                value={value.url}
                onChange={(event) =>
                    onChange("url", event.target.value)
                }
                maxLength={PROJECT_LIMITS.url}
                placeholder="Посилання на проєкт"
                aria-label="Посилання на проєкт"
                className={inputClass}
                required
                disabled={saving}
            />
            <div className="space-y-2">

                <div className="flex items-center justify-between gap-2">

                    <span className="text-sm font-medium text-secondary">
                        Фото проєкту
                    </span>

                    <span className="text-xs text-tertiary">
                        Необов'язково
                    </span>

                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    disabled={saving}
                    className="hidden"
                />

                {previewUrl ? (

                    <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-muted">

                        <img
                            src={previewUrl}
                            alt="Прев'ю проєкту"
                            className="h-full w-full object-cover"
                        />

                        <button
                            type="button"
                            onClick={removeImage}
                            disabled={saving}
                            aria-label="Видалити фото"
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-surface/90 text-danger shadow-card transition hover:bg-danger-soft"
                        >
                            <X size={18} />
                        </button>

                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            disabled={saving}
                            className="absolute bottom-2 right-2 rounded-lg bg-surface/90 px-3 py-2 text-xs font-semibold text-primary shadow-card"
                        >
                            Замінити фото
                        </button>

                    </div>

                ) : (

                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => inputRef.current?.click()}
                        className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border-strong bg-muted text-secondary transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
                    >

                        <ImagePlus
                            size={30}
                            strokeWidth={1.6}
                        />

                        <span className="text-sm font-semibold">
                            Додати фото проєкту
                        </span>

                        <span className="text-xs text-tertiary">
                            JPG, PNG, WebP • до 10 МБ
                        </span>

                    </button>

                )}

            </div>
            <textarea
                value={value.description}
                onChange={(event) =>
                    onChange("description", event.target.value)
                }
                rows={3}
                maxLength={PROJECT_LIMITS.description}
                placeholder="Опис (необов'язково)"
                aria-label="Опис проєкту"
                className={`${inputClass} resize-y`}
                disabled={saving}
            />

            <div className="flex flex-wrap justify-end gap-2">

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-secondary transition hover:bg-hover"
                >
                    <X size={16} />
                    Скасувати
                </button>

                <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-hover disabled:opacity-50"
                >
                    <Check size={16} />
                    {saving ? "Збереження..." : "Зберегти"}
                </button>

            </div>

        </form>
    );
}