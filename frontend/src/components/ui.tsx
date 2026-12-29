import Link from "next/link";
import ReactMarkdown from "react-markdown";
import type { Album, Media, PostSummary } from "@/lib/api";
import { dateParts, formatDate, type Dict, type Locale } from "@/lib/i18n";

/** Responsive image from an uploaded asset: small rendition first, full size when the slot is large. */
export function Picture({ media, sizes, className, eager }: { media: Media; sizes: string; className?: string; eager?: boolean }) {
  const set = media.width && media.width > 720 ? `${media.thumb} 720w, ${media.url} ${media.width}w` : undefined;
  return (
    <img
      src={set ? media.thumb : media.url}
      srcSet={set}
      sizes={set ? sizes : undefined}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={media.alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
    />
  );
}

export function PageHead({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="page-head">
      <div className="wrap">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
    </div>
  );
}

export function SectionHead({ title, href, more }: { title: string; href?: string; more?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {href && more && <Link href={href}>{more}</Link>}
    </div>
  );
}

/** One dated line of the public diary. The date rail is the site's signature element. */
export function Entry({ post, locale, withImage }: { post: PostSummary; locale: Locale; withImage?: boolean }) {
  const d = dateParts(post.published_at, locale);
  const meta = [post.category?.name, post.location].filter(Boolean).join(", ");
  return (
    <article className="entry">
      <time dateTime={post.published_at} className="entry-date">
        <span className="entry-day">{d.day}</span>
        <span>{d.month}</span>
        <span>{d.year}</span>
      </time>
      <div className="entry-body">
        {meta && <p className="entry-meta">{meta}</p>}
        <h3>
          <Link href={`/${locale}/news/${post.slug}`}>{post.title}</Link>
        </h3>
        {post.summary && <p>{post.summary}</p>}
      </div>
      {withImage && post.cover && <Picture media={post.cover} sizes="180px" className="entry-thumb" />}
    </article>
  );
}

export function AlbumTile({ album, locale, t, sizes }: { album: Album; locale: Locale; t: Dict; sizes: string }) {
  return (
    <Link href={`/${locale}/gallery/${album.slug}`} className="album">
      <span className="album-image">{album.cover && <Picture media={album.cover} sizes={sizes} />}</span>
      <span className="album-title">{album.title}</span>
      <span className="album-meta">
        {formatDate(album.event_date, locale)}, {album.photo_count} {t.gallery.photos}
      </span>
    </Link>
  );
}

export function Prose({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        disallowedElements={["img", "script", "iframe"]}
        components={{
          a: ({ href, children: c }) =>
            href?.startsWith("/") ? <Link href={href}>{c}</Link> : <a href={href} rel="noopener noreferrer" target="_blank">{c}</a>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

export function Pagination({ count, page, pageSize, makeHref, t }: { count: number; page: number; pageSize: number; makeHref: (p: number) => string; t: Dict }) {
  const pages = Math.ceil(count / pageSize);
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label={t.page.label}>
      {page > 1 ? <Link href={makeHref(page - 1)} rel="prev">{t.page.previous}</Link> : <span />}
      <span>{page} / {pages}</span>
      {page < pages ? <Link href={makeHref(page + 1)} rel="next">{t.page.next}</Link> : <span />}
    </nav>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function JsonLd({ data, nonce }: { data: object; nonce?: string }) {
  // "<" is escaped so content can never close the script element.
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
