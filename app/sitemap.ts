import type { MetadataRoute } from "next";
import { absoluteUrl, routes, sitemapPaths } from "@/lib/site";

/** Content revision for this SEO pass. Stable so later builds do not rewrite lastmod. */
const lastModified = new Date("2026-12-08T00:00:00.000Z");

const industryPriority = new Set<string>([
  routes.equipment,
  routes.valves,
  routes.hvac,
]);

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths.map((path) => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: path === routes.home ? "weekly" : "monthly",
    priority:
      path === routes.home || path === routes.hub
        ? 1
        : industryPriority.has(path)
          ? 0.8
          : 0.7,
  }));
}
