import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Entry, PageHead, Pagination } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates } from "@/lib/i18n";
import { one, pageNumber, setup, type PageProps } from "@/lib/page";

const PAGE_SIZE = 10;

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.news.title, description: t.news.intro, alternates: alternates(locale, "/news") };
}

export default async function NewsPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const sp = await props.searchParams;
  const category = one(sp.category);
  const q = one(sp.q).slice(0, 80);
  const page = pageNumber(sp.page);
  const [posts, categories] = await Promise.all([
    api.posts(locale, { category, q, page, page_size: PAGE_SIZE }),
    api.categories(locale),
  ]);
  const href = (next: { category?: string; page?: number }) => {
    const query = new URLSearchParams();
    const c = next.category ?? category;
    if (c) query.set("category", c);
    if (q && next.category === undefined) query.set("q", q);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const s = query.toString();
    return `/${locale}/news${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHead title={t.news.title} intro={t.news.intro} />
      <div className="wrap section news-layout">
        <aside className="filters">
          <form action={`/${locale}/news`} role="search" className="search">
            <label htmlFor="q">{t.news.search}</label>
            <div>
              <input id="q" name="q" type="search" defaultValue={q} maxLength={80} />
              <button type="submit" className="button button-quiet">{t.news.searchButton}</button>
            </div>
          </form>
          <ul className="chips">
            <li><Link href={`/${locale}/news`} aria-current={!category && !q ? "true" : undefined}>{t.news.all}</Link></li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={href({ category: c.slug, page: 1 })} aria-current={c.slug === category ? "true" : undefined}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
        <div>
          {q && <p className="result-note">{t.news.resultsFor}: “{q}” ({posts.count})</p>}
          {posts.results.length === 0 ? (
            <Empty>{t.news.none}</Empty>
          ) : (
            <div className="diary diary-full">
              {posts.results.map((post) => <Entry key={post.slug} post={post} locale={locale} withImage />)}
            </div>
          )}
          <Pagination count={posts.count} page={page} pageSize={PAGE_SIZE} makeHref={(p) => href({ page: p })} t={t} />
        </div>
      </div>
    </>
  );
}
