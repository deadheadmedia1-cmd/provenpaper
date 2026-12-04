import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  // Do not advertise URLs until launch indexing is approved.
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "true") {
    return [];
  }
  return [{ url: siteConfig.origin, changeFrequency: "monthly", priority: 1 }];
}

export const dynamic = "force-static";
