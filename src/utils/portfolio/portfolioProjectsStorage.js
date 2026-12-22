const CLOUDINARY_CLOUD_NAME = "djjhf64uc";

const CLOUDINARY_UPLOAD_PRESET = "user_photos";

export async function uploadPortfolioProjectImage(file) {

    const formData = new FormData();

    formData.append("file", file);

    formData.append(
        "upload_preset",
        CLOUDINARY_UPLOAD_PRESET
    );

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error?.message ||
            "Не вдалося завантажити фото проєкту"
        );
    }

    return {
        imageUrl: data.secure_url,
        imagePublicId: data.public_id,
    };
}