import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { locales, siteUrl } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${base}/en${path}`,
    lastModified,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])) },
  });
  const pages = ["", "/about", "/news", "/gallery", "/contact"].map((p) => entry(p));
  try {
    const [posts, albums] = await Promise.all([api.posts("en", { page_size: 60 }), api.albums("en", { page_size: 60 })]);
    return [
      ...pages,
      ...posts.results.map((p) => entry(`/news/${p.slug}`, p.published_at)),
      ...albums.results.map((a) => entry(`/gallery/${a.slug}`, a.event_date)),
    ];
  } catch {
    return pages;
  }
}
