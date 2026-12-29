import type { Metadata } from "next";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Empty, PageHead, Pagination } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates, formatDate } from "@/lib/i18n";
import { pageNumber, setup, type PageProps } from "@/lib/page";

const PAGE_SIZE = 8;

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.videos.title, description: t.videos.intro, alternates: alternates(locale, "/videos") };
}

export default async function VideosPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const page = pageNumber((await props.searchParams).page);
  const videos = await api.videos(locale, { page, page_size: PAGE_SIZE });

  return (
    <>
      <PageHead title={t.videos.title} intro={t.videos.intro} />
      <div className="wrap section">
        {videos.results.length === 0 ? (
          <Empty>{t.videos.none}</Empty>
        ) : (
          <div className="videos">
            {videos.results.map((v) => (
              <figure key={v.id}>
                <VideoPlayer video={v} playLabel={t.videos.play} />
                <figcaption>
                  {v.title}
                  <time dateTime={v.published_at}>{formatDate(v.published_at, locale)}</time>
                  {v.description && <span>{v.description}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <Pagination count={videos.count} page={page} pageSize={PAGE_SIZE} makeHref={(p) => `/${locale}/videos${p > 1 ? `?page=${p}` : ""}`} t={t} />
      </div>
    </>
  );
}
