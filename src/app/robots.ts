import type { MetadataRoute } from "next";

const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

export default function robots(): MetadataRoute.Robots {
  if (allowIndexing) {
    return {
      rules: {
        userAgent: "*",
        allow: "/",
      },
      sitemap: `${process.env.NEXT_PUBLIC_SITE_URL || "https://provenpaper.com"}/sitemap.xml`,
    };
  }

  // Pre-launch: block all crawlers (Google, Bing, etc.)
  return {
    rules: [
      { userAgent: "*", disallow: "/" },
      { userAgent: "Googlebot", disallow: "/" },
      { userAgent: "Googlebot-Image", disallow: "/" },
      { userAgent: "Bingbot", disallow: "/" },
    ],
  };
}

export const dynamic = "force-static";
