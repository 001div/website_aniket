import type { Metadata } from "next";
import { AlbumTile, Empty, PageHead, Pagination } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates } from "@/lib/i18n";
import { pageNumber, setup, type PageProps } from "@/lib/page";

const PAGE_SIZE = 12;

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.gallery.title, description: t.gallery.intro, alternates: alternates(locale, "/gallery") };
}

export default async function GalleryPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const page = pageNumber((await props.searchParams).page);
  const albums = await api.albums(locale, { page, page_size: PAGE_SIZE });

  return (
    <>
      <PageHead title={t.gallery.title} intro={t.gallery.intro} />
      <div className="wrap section">
        {albums.results.length === 0 ? (
          <Empty>{t.gallery.none}</Empty>
        ) : (
          <div className="albums">
            {albums.results.map((a) => <AlbumTile key={a.slug} album={a} locale={locale} t={t} sizes="(min-width: 60rem) 24rem, (min-width: 36rem) 50vw, 100vw" />)}
          </div>
        )}
        <Pagination count={albums.count} page={page} pageSize={PAGE_SIZE} makeHref={(p) => `/${locale}/gallery${p > 1 ? `?page=${p}` : ""}`} t={t} />
      </div>
    </>
  );
}
