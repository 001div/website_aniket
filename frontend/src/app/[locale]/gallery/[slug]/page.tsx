import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoGrid } from "@/components/Lightbox";
import { Empty } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates, formatDate } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

type Props = PageProps<{ slug: string }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, params } = await setup(props);
  const album = await api.album(locale, params.slug);
  if (!album) return {};
  return {
    title: album.title,
    description: album.description || album.title,
    alternates: alternates(locale, `/gallery/${album.slug}`),
    openGraph: { images: album.cover ? [album.cover.url] : undefined },
  };
}

export default async function AlbumPage(props: Props) {
  const { locale, t, params } = await setup(props);
  const album = await api.album(locale, params.slug);
  if (!album) notFound();

  return (
    <div className="wrap section album-page">
      <p className="crumb"><Link href={`/${locale}/gallery`}>{t.gallery.back}</Link></p>
      <h1>{album.title}</h1>
      <p className="post-meta">
        <time dateTime={album.event_date}>{formatDate(album.event_date, locale)}</time>
        <span>{album.photo_count} {t.gallery.photos}</span>
      </p>
      {album.description && <p className="post-summary">{album.description}</p>}
      {album.photos.length === 0 ? (
        <Empty>{t.gallery.none}</Empty>
      ) : (
        <PhotoGrid photos={album.photos} labels={{ open: t.gallery.open, close: t.close, previous: t.gallery.previous, next: t.gallery.next, of: t.gallery.of }} />
      )}
    </div>
  );
}
