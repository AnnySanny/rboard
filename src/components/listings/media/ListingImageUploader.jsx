import { useRef, useState } from "react";
import Swal from "sweetalert2";
import { Info } from "lucide-react";
const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function ListingImageUploader({
    images,
    onChange,
    disabled = false,
}) {
    const inputRef = useRef(null);
    const [isDragging, setIsDragging] =
        useState(false);
    const processImages = async (files) => {
        const selectedFiles = Array.from(
            files || []
        );

        if (selectedFiles.length === 0) {
            return;
        }

        const availableSlots =
            MAX_IMAGES - images.length;

        if (availableSlots <= 0) {
            await Swal.fire({
                icon: "info",
                title: "Досягнуто ліміт",
                text: "До одного оголошення можна додати максимум 10 фотографій.",
                confirmButtonText: "Добре",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        if (
            selectedFiles.length >
            availableSlots
        ) {
            await Swal.fire({
                icon: "warning",
                title: "Забагато фотографій",
                text: `Можна додати ще максимум ${availableSlots}.`,
                confirmButtonText: "Добре",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        const invalidType =
            selectedFiles.find(
                (file) =>
                    !file.type.startsWith(
                        "image/"
                    )
            );

        if (invalidType) {
            await Swal.fire({
                icon: "warning",
                title: "Неправильний формат",
                text: "Можна додавати лише зображення.",
                confirmButtonText: "Добре",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        const oversizedFile =
            selectedFiles.find(
                (file) =>
                    file.size > MAX_FILE_SIZE
            );

        if (oversizedFile) {
            await Swal.fire({
                icon: "warning",
                title: "Файл завеликий",
                text: "Розмір однієї фотографії не повинен перевищувати 10 МБ.",
                confirmButtonText: "Добре",
                confirmButtonColor: "#2563eb",
                background: "rgb(var(--color-elevated))",
                color: "rgb(var(--color-primary))",
            });

            return;
        }

        const newImages =
            selectedFiles.map((file) => ({
                file,
                previewUrl:
                    URL.createObjectURL(file),
                id: `${file.name}-${file.size}-${file.lastModified}`,
            }));

        onChange([
            ...images,
            ...newImages,
        ]);
    };

    const handleSelectImages = async (event) => {
        await processImages(
            event.target.files
        );

        event.target.value = "";
    };
    const handleDragEnter = (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (
            disabled ||
            images.length >= MAX_IMAGES
        ) {
            return;
        }

        setIsDragging(true);
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        event.stopPropagation();

        if (
            disabled ||
            images.length >= MAX_IMAGES
        ) {
            return;
        }

        event.dataTransfer.dropEffect =
            "copy";

        setIsDragging(true);
    };

    const handleDragLeave = (event) => {
        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);
    };

    const handleDrop = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);

        if (
            disabled ||
            images.length >= MAX_IMAGES
        ) {
            return;
        }

        await processImages(
            event.dataTransfer.files
        );
    };
    const handleRemoveImage = (index) => {
        const imageToRemove =
            images[index];

        if (
            !imageToRemove?.isExisting &&
            imageToRemove?.previewUrl
        ) {
            URL.revokeObjectURL(
                imageToRemove.previewUrl
            );
        }

        onChange(
            images.filter(
                (_, imageIndex) =>
                    imageIndex !== index
            )
        );
    };

    return (
        <div>
            <div className="mb-2 flex items-center justify-between gap-4">
                <label className="text-sm font-semibold text-secondary">
                    Фотографії{" "}
                    <span className="font-normal text-tertiary">
                        — необов’язково
                    </span>
                </label>

                <span className="text-xs font-medium text-tertiary">
                    {images.length}/{MAX_IMAGES}
                </span>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleSelectImages}
                disabled={
                    disabled ||
                    images.length >= MAX_IMAGES
                }
                className="hidden"
            />

            <div
                onClick={() => {
                    if (
                        !disabled &&
                        images.length < MAX_IMAGES
                    ) {
                        inputRef.current?.click();
                    }
                }}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                    if (
                        event.key === "Enter" ||
                        event.key === " "
                    ) {
                        event.preventDefault();

                        if (
                            !disabled &&
                            images.length <
                            MAX_IMAGES
                        ) {
                            inputRef.current?.click();
                        }
                    }
                }}
                className={`flex w-full cursor-pointer flex-row items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-4 text-sm font-semibold transition sm:flex-col sm:rounded-2xl sm:px-6 sm:py-7 
              ${isDragging
                        ? "scale-[1.01] border-accent bg-accent-soft text-accent"
                        : "border-border-strong bg-muted text-secondary hover:border-accent hover:bg-accent-soft hover:text-accent"
                    }
                    ${disabled ||
                        images.length >= MAX_IMAGES
                        ? "cursor-not-allowed opacity-60"
                        : ""
                    }`}
            >
                <svg
                    className={`h-5 w-5 shrink-0 transition sm:h-7 sm:w-7 
 ${isDragging
                            ? "text-accent"
                            : "text-accent/80"
                        }
                        `}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <rect
                        x="3"
                        y="3"
                        width="18"
                        height="18"
                        rx="2"
                    />

                    <circle
                        cx="8.5"
                        cy="8.5"
                        r="1.5"
                    />

                    <path d="m21 15-5-5L5 21" />
                </svg>

                <span>
                    {images.length >= MAX_IMAGES
                        ? "Додано максимум фотографій"
                        : isDragging
                            ? "Відпустіть фотографії тут"
                            : (
                                <>
                                    <span className="sm:hidden">
                                        Обрати фото з галереї
                                    </span>

                                    <span className="hidden sm:inline">
                                        Додати фотографії
                                    </span>
                                </>
                            )}
                </span>

                {images.length < MAX_IMAGES &&
                    !disabled && (
                        <span className="hidden text-xs font-normal text-tertiary sm:block">
                            Натисніть або перетягніть
                            файли в цю область
                        </span>
                    )}
            </div>

            <div
                className="mx-auto mt-3 flex w-fit max-w-full
        items-center justify-center gap-2
        rounded-xl border border-warning-border
        bg-warning-soft px-3 py-2
        text-center text-[11px] font-semibold
        text-warning sm:text-xs"
            >
                <Info
                    size={16}
                    strokeWidth={2}
                    className="shrink-0"
                />

                <span>
                    JPG, PNG, WebP • До 10 МБ на фото
                </span>
            </div>

            {images.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {images.map(
                        (image, index) => (
                            <div
                                key={image.id}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                            >
                                <img
                                    src={
                                        image.previewUrl
                                    }
                                    alt={`Фото ${index + 1
                                        }`}
                                    className="h-full w-full object-cover"
                                />

                                {index === 0 && (
                                    <span className="absolute bottom-2 left-2 rounded-lg bg-slate-950/75 px-2 py-1 text-[10px] font-bold text-white">
                                        Головне
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleRemoveImage(
                                            index
                                        )
                                    }
                                    disabled={disabled}
                                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-surface/90 text-danger shadow-card transition hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-60"
                                    aria-label="Видалити фото"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M18 6 6 18" />
                                        <path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            </div>
                        )
                    )}
                </div>
            )}
        </div>
    );
}