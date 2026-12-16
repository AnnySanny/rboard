import { generateSitemap } from "../../scripts/generate-sitemap.mjs";

export default async () => {
    try {
        const xml = await generateSitemap();

        return new Response(xml, {
            status: 200,
            headers: {
                "Content-Type": "application/xml; charset=utf-8",
                "Cache-Control": "public, max-age=300",
                "Netlify-CDN-Cache-Control":
                    "public, max-age=21600, durable",
            },
        });
    } catch (error) {
        console.error("Sitemap generation error:", error);

        return new Response(
            "Sitemap temporarily unavailable",
            {
                status: 503,
                headers: {
                    "Cache-Control": "no-store",
                    "Retry-After": "300",
                },
            }
        );
    }
};