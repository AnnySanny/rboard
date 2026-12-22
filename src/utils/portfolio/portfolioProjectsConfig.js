export const PROJECT_LIMITS = {
    name: 80,
    url: 2048,
    description: 500,
    imageSize: 10 * 1024 * 1024,
};

export const PROJECT_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

export const createPortfolioProject = () => ({
    name: "",
    url: "",
    description: "",
    imageUrl: "",
    imagePublicId: "",
    imageFile: null,
});

export function normalizeProjectUrl(value) {
    const raw = String(value || "").trim();

    if (!raw) return "";

    try {
        const url = new URL(
            /^[a-z][a-z\d+.-]*:/i.test(raw)
                ? raw
                : `https://${raw}`
        );

        if (
            !["http:", "https:"].includes(url.protocol) ||
            !url.hostname ||
            url.username ||
            url.password
        ) {
            return "";
        }

        return url.href;

    } catch {
        return "";
    }
}

export function getProjectDomain(value) {
    const url = normalizeProjectUrl(value);

    return url
        ? new URL(url).hostname.replace(/^www\./, "")
        : "";
}