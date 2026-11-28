import type { MetadataRoute } from "next";

import { PUBLIC_PAGE_SLUGS } from "@/constants/public-pages";
import { siteUrl } from "@/lib/seo/alternates";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGE_SLUGS.map((slug) => {
    const path = slug === "" ? "/" : `/${slug}`;
    return { url: siteUrl(path) };
  });
}
