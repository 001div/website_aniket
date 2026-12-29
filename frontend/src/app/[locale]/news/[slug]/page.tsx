import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Entry, JsonLd, Picture, Prose, SectionHead } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates, formatDate, siteUrl } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

type Props = PageProps<{ slug: string }>;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, params } = await setup(props);
  const post = await api.post(locale, params.slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    alternates: alternates(locale, `/news/${post.slug}`),
    openGraph: { type: "article", title: post.title, description: post.summary, publishedTime: post.published_at, modifiedTime: post.updated_at, images: post.cover ? [post.cover.url] : undefined },
  };
}

export default async function PostPage(props: Props) {
  const { locale, t, params } = await setup(props);
  const [post, site] = await Promise.all([api.post(locale, params.slug), api.site(locale)]);
  if (!post) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const url = `${siteUrl()}/${locale}/news/${post.slug}`;
  const meta = [formatDate(post.published_at, locale), post.location, post.category?.name].filter(Boolean);

  return (
    <>
      <article className="wrap article post">
        <p className="crumb"><Link href={`/${locale}/news`}>{t.news.back}</Link></p>
        <h1>{post.title}</h1>
        <p className="post-meta">
          <time dateTime={post.published_at}>{meta[0]}</time>
          {meta.slice(1).map((m) => <span key={m}>{m}</span>)}
        </p>
        {post.summary && <p className="post-summary">{post.summary}</p>}
        {post.cover && <Picture media={post.cover} sizes="(min-width: 60rem) 52rem, 100vw" className="post-cover" eager />}
        <Prose>{post.body}</Prose>
        <p className="article-foot">
          <a href={`https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`} rel="noopener noreferrer" target="_blank">{t.news.share}</a>
        </p>
      </article>

      {post.related.length > 0 && (
        <section className="wrap section">
          <SectionHead title={t.news.related} href={`/${locale}/news`} more={t.news.back} />
          <div className="diary diary-full">
            {post.related.map((p) => <Entry key={p.slug} post={p} locale={locale} />)}
          </div>
        </section>
      )}

      <JsonLd
        nonce={nonce}
        data={{
          "@context": "https://schema.org", "@type": "NewsArticle", headline: post.title, description: post.summary,
          datePublished: post.published_at, dateModified: post.updated_at, inLanguage: locale, mainEntityOfPage: url,
          image: post.cover ? [post.cover.url] : undefined,
          publisher: { "@type": "Organization", name: site.settings.site_name },
          author: { "@type": "Organization", name: site.settings.site_name },
        }}
      />
    </>
  );
}
