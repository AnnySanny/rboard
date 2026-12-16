import { useEffect } from "react";
const categorySeo = {
    sale: {
        title: "Продаж у Рахові — оголошення про продаж | RBoard",
        description:
            "Оголошення про продаж у Рахові та Рахівському районі. Товари, техніка, речі та інші пропозиції від місцевих жителів на RBoard.",
    },

    buy: {
        title: "Купівля у Рахові — оголошення про купівлю | RBoard",
        description:
            "Оголошення про купівлю в Рахові та Рахівському районі. Знайдіть актуальні пропозиції від місцевих жителів на RBoard.",
    },

    rent: {
        title: "Оренда в Рахові — житло та інші оголошення | RBoard",
        description:
            "Актуальні оголошення про оренду в Рахові та Рахівському районі. Житло, приміщення та інші пропозиції на RBoard.",
    },

    services: {
        title: "Послуги в Рахові — місцеві майстри та спеціалісти | RBoard",
        description:
            "Послуги в Рахові та Рахівському районі. Знайдіть майстрів, спеціалістів та актуальні пропозиції послуг на RBoard.",
    },

    jobs: {
        title: "Робота в Рахові — вакансії та оголошення | RBoard",
        description:
            "Робота та вакансії в Рахові й Рахівському районі. Актуальні оголошення роботодавців і пошук роботи на RBoard.",
    },

    questions: {
        title: "Питання та пошук допомоги в Рахові | RBoard",
        description:
            "Питання від жителів Рахова та Рахівського району. Пошук інформації, рекомендацій і допомоги на локальній дошці RBoard.",
    },

    exchange: {
        title: "Обмін у Рахові — оголошення | RBoard",
        description:
            "Оголошення про обмін у Рахові та Рахівському районі. Переглядайте актуальні пропозиції обміну на RBoard.",
    },

    free: {
        title: "Віддам безкоштовно в Рахові | RBoard",
        description:
            "Безкоштовні оголошення в Рахові та Рахівському районі. Речі та інші пропозиції, які місцеві жителі віддають безкоштовно.",
    },

    "lost-found": {
        title: "Загублено та знайдено в Рахові | RBoard",
        description:
            "Загублені та знайдені речі в Рахові й Рахівському районі. Переглядайте та публікуйте оголошення на RBoard.",
    },

    events: {
        title: "Події в Рахові — місцеві оголошення | RBoard",
        description:
            "Події та заходи в Рахові й Рахівському районі. Актуальні місцеві оголошення про події на RBoard.",
    },

    community: {
        title: "Оголошення громади Рахова | RBoard",
        description:
            "Оголошення громади Рахова та Рахівського району. Важлива місцева інформація та актуальні повідомлення на RBoard.",
    },

    other: {
        title: "Інші оголошення в Рахові | RBoard",
        description:
            "Інші актуальні оголошення Рахова та Рахівського району, які не належать до основних категорій RBoard.",
    },
};
    const SITE_URL = "https://rboard.netlify.app";
    const DEFAULT_IMAGE = `${SITE_URL}/logo.webp`;

    const DEFAULT_TITLE =
        "RBoard — оголошення Рахів | Купівля, продаж, робота та послуги";

    const DEFAULT_DESCRIPTION =
        "RBoard — локальна дошка оголошень Рахова. Купівля та продаж товарів, робота, оренда, послуги, події та оголошення громади.";

    const getListingImageUrls = (listing) =>
        (listing?.images || [])
            .map((image) =>
                typeof image === "string"
                    ? image
                    : image?.imageUrl
            )
            .filter(Boolean);

    const setMeta = (attribute, name, content) => {
        let element = document.head.querySelector(
            `meta[${attribute}="${name}"]`
        );

        if (content == null) {
            element?.remove();
            return;
        }

        if (!element) {
            element = document.createElement("meta");
            element.setAttribute(attribute, name);
            document.head.appendChild(element);
        }

        element.setAttribute("content", content);
    };

    const setCanonical = (url) => {
        let element = document.head.querySelector(
            'link[rel="canonical"]'
        );

        if (!url) {
            element?.remove();
            return;
        }

        if (!element) {
            element = document.createElement("link");
            element.setAttribute("rel", "canonical");
            document.head.appendChild(element);
        }

        element.setAttribute("href", url);
    };

export const applySEO = ({
        title = DEFAULT_TITLE,
        description = DEFAULT_DESCRIPTION,
        url = null,
        image = DEFAULT_IMAGE,
        robots = "index, follow",
    } = {}) => {
        document.title = title;

        setMeta("name", "description", description);
        setMeta("name", "robots", robots);

        setCanonical(url);

        setMeta("property", "og:title", title);
        setMeta("property", "og:description", description);
        setMeta("property", "og:url", url);
        setMeta("property", "og:image", image);

        setMeta("name", "twitter:title", title);
        setMeta("name", "twitter:description", description);
        setMeta("name", "twitter:image", image);
    };

    const useListingSEO = ({
        selectedListing,
        categorySlug,
        listingId,
        directListingState,
    }) => {
        useEffect(() => {
            if (listingId) {
                const listingUrl =
                    `${SITE_URL}/listing/${listingId}`;

                const isUnavailable =
                    !selectedListing &&
                    directListingState?.id === listingId &&
                    directListingState?.status === "unavailable";

                if (isUnavailable) {
                    applySEO({
                        title: "Оголошення недоступне | RBoard",
                        description:
                            "Оголошення видалено або термін його дії завершився.",
                        url: listingUrl,
                        robots: "noindex, follow",
                    });
                } else if (selectedListing) {
                    const location =
                        selectedListing.city ||
                        selectedListing.location ||
                        "Рахів";

                    const rawDescription =
                        selectedListing.description?.trim() ||
                        `${selectedListing.category || "Оголошення"} у ${location}. Переглянути детальну інформацію на RBoard.`;

                    const description =
                        rawDescription.length > 160
                            ? `${rawDescription.slice(0, 157)}...`
                            : rawDescription;

                    applySEO({
                        title:
                            `${selectedListing.title} — ${location} | RBoard`,
                        description,
                        url: listingUrl,
                        image:
                            getListingImageUrls(selectedListing)[0] ||
                            DEFAULT_IMAGE,
                    });
                } else {
                    // Правильна адреса ще до завантаження Firebase
                    applySEO({
                        url: listingUrl,
                    });
                }
            } else {
                const currentCategorySeo =
                    categorySlug &&
                        Object.prototype.hasOwnProperty.call(
                            categorySeo,
                            categorySlug
                        )
                        ? categorySeo[categorySlug]
                        : null;

                if (currentCategorySeo) {
                    applySEO({
                        ...currentCategorySeo,
                        url: `${SITE_URL}/category/${categorySlug}`,
                    });
                } else if (categorySlug) {
                    applySEO({
                        robots: "noindex, follow",
                    });
                } else {
                    applySEO({
                        url: `${SITE_URL}/`,
                    });
                }
            }

            return () => {
                applySEO();
            };
        }, [
            selectedListing,
            categorySlug,
            listingId,
            directListingState,
        ]);

        useEffect(() => {
            const scriptId = "listing-structured-data";

            const oldScript =
                document.getElementById(scriptId);

            if (oldScript) {
                oldScript.remove();
            }

            if (!selectedListing) {
                return;
            }

            const listingUrl =
                `https://rboard.netlify.app/listing/${selectedListing.id}`;

            const location =
                selectedListing.city ||
                selectedListing.location ||
                "Рахів";

            const description =
                selectedListing.description ||
                `${selectedListing.category || "Оголошення"} у ${location}`;

            const structuredData = {
                "@context": "https://schema.org",
                "@type": "WebPage",

                "@id": listingUrl,
                url: listingUrl,

                name: selectedListing.title,
                description,

                inLanguage: "uk",

                mainEntity: {
                    "@type": "CreativeWork",

                    name: selectedListing.title,
                    description,

                    url: listingUrl,

                    ...(getListingImageUrls(selectedListing).length > 0 && {
                        image: getListingImageUrls(selectedListing),
                    }),

                    ...(selectedListing.createdAt instanceof Date && {
                        datePublished:
                            selectedListing.createdAt.toISOString(),
                    }),

                    contentLocation: {
                        "@type": "Place",

                        name: location,

                        address: {
                            "@type": "PostalAddress",

                            addressLocality:
                                selectedListing.city ||
                                location,

                            ...(selectedListing.region && {
                                addressRegion:
                                    selectedListing.region,
                            }),

                            addressCountry: "UA",
                        },
                    },
                },
            };

            const script =
                document.createElement("script");

            script.id = scriptId;
            script.type = "application/ld+json";

            script.textContent =
                JSON.stringify(structuredData);

            document.head.appendChild(script);

            return () => {
                const currentScript =
                    document.getElementById(scriptId);

                if (currentScript) {
                    currentScript.remove();
                }
            };
        }, [selectedListing]);
    };

    export default useListingSEO;