import type { Locale } from "./i18n";

const API = process.env.API_INTERNAL_URL ?? "http://localhost:8000";
// Seconds before published changes appear on the public site.
const REVALIDATE = Number(process.env.CONTENT_REVALIDATE_SECONDS ?? 30);

export type Media = { url: string; thumb: string; width: number | null; height: number | null; alt: string; name: string; size: number };
export type Category = { slug: string; name: string };
export type PostSummary = {
  slug: string; title: string; summary: string; location: string; published_at: string;
  is_featured: boolean; category: Category | null; cover: Media | null;
};
export type Post = PostSummary & { body: string; updated_at: string; related: PostSummary[] };
export type Album = { slug: string; title: string; description: string; event_date: string; photo_count: number; cover: Media | null };
export type Photo = { id: number; caption: string; image: Media };
export type AlbumDetail = Album & { photos: Photo[] };
export type Video = {
  id: number; title: string; description: string; source: "youtube" | "upload"; youtube_id: string;
  published_at: string; file: Media | null; poster: Media | null;
};
export type Doc = { id: number; title: string; description: string; published_at: string; file: Media };
export type Achievement = { id: number; title: string; description: string; issuer: string; date: string; image: Media | null };
export type Profile = {
  name: string; designation: string; intro: string; biography: string; mission: string; vision: string;
  portrait: Media | null; highlights: { value: string; label: string }[]; updated_at: string;
};
export type Banner = { id: number; title: string; subtitle: string; link_url: string; link_label: string; image: Media };
export type Announcement = { id: number; text: string; link_url: string };
export type Site = {
  settings: {
    site_name: string; tagline: string; meta_description: string; address: string; office_hours: string;
    phone: string; whatsapp: string; email: string; logo: Media | null;
    facebook_url: string; x_url: string; instagram_url: string; youtube_url: string;
  };
  profile: { name: string; designation: string };
  announcements: Announcement[];
};
export type Home = { profile: Profile; banners: Banner[]; posts: PostSummary[]; albums: Album[]; videos: Video[]; achievements: Achievement[] };
export type Paged<T> = { count: number; next: string | null; previous: string | null; results: T[] };
export type ArchiveYear = { year: number; months: { month: number; posts: number; albums: number; videos: number; documents: number }[] };

type Params = Record<string, string | number | undefined>;

async function get<T>(path: string, locale: Locale, params: Params = {}): Promise<T | null> {
  const query = new URLSearchParams({ lang: locale });
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") query.set(k, String(v));
  const res = await fetch(`${API}/api/v1/public/${path}?${query}`, { next: { revalidate: REVALIDATE } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} responded ${res.status}`);
  return res.json() as Promise<T>;
}

const must = async <T>(p: Promise<T | null>): Promise<T> => {
  const v = await p;
  if (v === null) throw new Error("Unexpected empty API response");
  return v;
};

export const api = {
  site: (l: Locale) => must(get<Site>("site", l)),
  home: (l: Locale) => must(get<Home>("home", l)),
  profile: (l: Locale) => must(get<Profile>("profile", l)),
  categories: (l: Locale) => must(get<Category[]>("categories", l)),
  posts: (l: Locale, p: Params = {}) => must(get<Paged<PostSummary>>("posts", l, p)),
  post: (l: Locale, slug: string) => get<Post>(`posts/${encodeURIComponent(slug)}`, l),
  albums: (l: Locale, p: Params = {}) => must(get<Paged<Album>>("albums", l, p)),
  album: (l: Locale, slug: string) => get<AlbumDetail>(`albums/${encodeURIComponent(slug)}`, l),
  videos: (l: Locale, p: Params = {}) => must(get<Paged<Video>>("videos", l, p)),
  documents: (l: Locale, p: Params = {}) => must(get<Paged<Doc>>("documents", l, p)),
  achievements: (l: Locale) => must(get<Achievement[]>("achievements", l)),
  archive: (l: Locale) => must(get<ArchiveYear[]>("archive", l)),
};
