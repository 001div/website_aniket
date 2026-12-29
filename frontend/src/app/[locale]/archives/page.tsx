import type { Metadata } from "next";
import Link from "next/link";
import { VideoPlayer } from "@/components/VideoPlayer";
import { AlbumTile, Empty, Entry, PageHead } from "@/components/ui";
import { api, type Doc } from "@/lib/api";
import { alternates, formatDate, type Dict, type Locale } from "@/lib/i18n";
import { one, setup, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.archives.title, description: t.archives.intro, alternates: alternates(locale, "/archives") };
}

const fileSize = (bytes: number) => (bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function Documents({ docs, locale, t }: { docs: Doc[]; locale: Locale; t: Dict }) {
  return (
    <ul className="documents">
      {docs.map((d) => (
        <li key={d.id}>
          <div>
            <a href={d.file.url} download={d.file.name}>{d.title}</a>
            {d.description && <p>{d.description}</p>}
          </div>
          <span>{formatDate(d.published_at, locale)}</span>
          <span>{d.file.name.split(".").pop()?.toUpperCase()}, {fileSize(d.file.size)}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ArchivesPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const sp = await props.searchParams;
  const year = parseInt(one(sp.year), 10) || undefined;
  const month = Math.min(12, Math.max(1, parseInt(one(sp.month), 10) || 0)) || undefined;
  const showDocs = one(sp.view) === "documents";
  const summary = await api.archive(locale);
  const period = year && month ? { year, month, page_size: 60 } : null;

  const [posts, albums, videos, documents] = await Promise.all([
    period ? api.posts(locale, period) : null,
    period ? api.albums(locale, period) : null,
    period ? api.videos(locale, period) : null,
    period || showDocs ? api.documents(locale, period ?? { page_size: 60 }) : null,
  ]);
  const empty = period && !posts?.count && !albums?.count && !videos?.count && !documents?.count;

  return (
    <>
      <PageHead title={t.archives.title} intro={t.archives.intro} />
      <div className="wrap section archive-layout">
        <nav className="archive-index" aria-label={t.archives.title}>
          {summary.length === 0 && <Empty>{t.archives.none}</Empty>}
          {summary.map((y) => (
            <section key={y.year}>
              <h2>{y.year}</h2>
              <ul>
                {y.months.map((m) => {
                  const total = m.posts + m.albums + m.videos + m.documents;
                  const current = y.year === year && m.month === month;
                  return (
                    <li key={m.month}>
                      <Link href={`/${locale}/archives?year=${y.year}&month=${m.month}`} aria-current={current ? "true" : undefined} scroll={false}>
                        <span>{t.months[m.month - 1]}</span>
                        <span>{total}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <p><Link href={`/${locale}/archives?view=documents`} aria-current={showDocs && !period ? "true" : undefined}>{t.archives.allDocs}</Link></p>
        </nav>

        <div className="archive-results">
          {!period && !showDocs && <Empty>{t.archives.choose}</Empty>}
          {period && <h2 className="archive-period">{t.months[period.month - 1]} {period.year}</h2>}
          {empty && <Empty>{t.archives.nothing}</Empty>}
          {posts && posts.count > 0 && (
            <section>
              <h3>{t.archives.posts}</h3>
              <div className="diary diary-full">{posts.results.map((p) => <Entry key={p.slug} post={p} locale={locale} />)}</div>
            </section>
          )}
          {albums && albums.count > 0 && (
            <section>
              <h3>{t.archives.albums}</h3>
              <div className="albums albums-two">{albums.results.map((a) => <AlbumTile key={a.slug} album={a} locale={locale} t={t} sizes="(min-width: 60rem) 24rem, 100vw" />)}</div>
            </section>
          )}
          {videos && videos.count > 0 && (
            <section>
              <h3>{t.archives.videos}</h3>
              <div className="videos">
                {videos.results.map((v) => (
                  <figure key={v.id}><VideoPlayer video={v} playLabel={t.videos.play} /><figcaption>{v.title}</figcaption></figure>
                ))}
              </div>
            </section>
          )}
          {documents && documents.count > 0 && (
            <section>
              <h3>{t.archives.documents}</h3>
              <Documents docs={documents.results} locale={locale} t={t} />
            </section>
          )}
          {showDocs && !period && documents?.count === 0 && <Empty>{t.archives.none}</Empty>}
        </div>
      </div>
    </>
  );
}
