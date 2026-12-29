import type { Metadata } from "next";
import Link from "next/link";
import { BannerStage } from "@/components/BannerStage";
import { VideoPlayer } from "@/components/VideoPlayer";
import { AlbumTile, Entry, Picture, SectionHead } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale } = await setup(props);
  return { alternates: alternates(locale, "/") };
}

export default async function HomePage(props: PageProps) {
  const { locale, t } = await setup(props);
  const [home, site] = await Promise.all([api.home(locale), api.site(locale)]);
  const { profile, banners, posts, albums, videos, achievements } = home;
  const { settings } = site;
  const [lead, ...rest] = posts;

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-text">
            <h1>{profile.name}</h1>
            {profile.designation && <p className="hero-role">{profile.designation}</p>}
            {profile.intro && <p className="hero-intro">{profile.intro}</p>}
            <div className="hero-actions">
              <Link href={`/${locale}/about`} className="button button-gold">{t.home.about}</Link>
              <Link href={`/${locale}/contact`} className="button button-outline">{t.home.contact}</Link>
            </div>
          </div>
          {profile.portrait && (
            <div className="hero-portrait">
              <Picture media={profile.portrait} sizes="(min-width: 60rem) 26rem, 80vw" eager />
            </div>
          )}
        </div>
      </section>

      {profile.highlights.length > 0 && (
        <section className="wrap" aria-label={t.nav.achievements}>
          <dl className="figures">
            {profile.highlights.map((h) => (
              <div key={h.label}>
                <dt>{h.label}</dt>
                <dd>{h.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {banners.length > 0 && (
        <section className="wrap section">
          <BannerStage banners={banners} locale={locale} />
        </section>
      )}

      {lead && (
        <section className="wrap section">
          <SectionHead title={t.home.latest} href={`/${locale}/news`} more={t.home.allNews} />
          <div className="latest">
            <article className="lead">
              {lead.cover && (
                <Link href={`/${locale}/news/${lead.slug}`} tabIndex={-1} aria-hidden="true">
                  <Picture media={lead.cover} sizes="(min-width: 60rem) 36rem, 100vw" />
                </Link>
              )}
              <h3><Link href={`/${locale}/news/${lead.slug}`}>{lead.title}</Link></h3>
              <p>{lead.summary}</p>
            </article>
            <div className="diary">
              {rest.slice(0, 5).map((post) => <Entry key={post.slug} post={post} locale={locale} />)}
            </div>
          </div>
        </section>
      )}

      {albums.length > 0 && (
        <section className="band section">
          <div className="wrap">
            <SectionHead title={t.home.photos} href={`/${locale}/gallery`} more={t.home.allPhotos} />
            <div className="mosaic">
              {albums.slice(0, 3).map((album, i) => (
                <AlbumTile key={album.slug} album={album} locale={locale} t={t} sizes={i === 0 ? "(min-width: 60rem) 44rem, 100vw" : "(min-width: 60rem) 28rem, 100vw"} />
              ))}
            </div>
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section className="wrap section">
          <SectionHead title={t.home.videos} href={`/${locale}/videos`} more={t.home.allVideos} />
          <div className="videos">
            {videos.slice(0, 2).map((v) => (
              <figure key={v.id}>
                <VideoPlayer video={v} playLabel={t.videos.play} />
                <figcaption>{v.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {achievements.length > 0 && (
        <section className="wrap section">
          <SectionHead title={t.home.achievements} href={`/${locale}/achievements`} more={t.home.allAchievements} />
          <ol className="ledger">
            {achievements.map((a) => (
              <li key={a.id}>
                <time dateTime={a.date}>{a.date.slice(0, 4)}</time>
                <span className="ledger-title">{a.title}</span>
                <span className="ledger-issuer">{a.issuer}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="reach">
        <div className="wrap reach-grid">
          <div>
            <h2>{t.home.reach}</h2>
            <p>{t.home.reachBody}</p>
          </div>
          <ul>
            {settings.phone && <li><span>{t.contact.phone}</span><a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a></li>}
            {settings.whatsapp && <li><span>{t.contact.whatsapp}</span><a href={`https://wa.me/${settings.whatsapp}`} rel="noopener noreferrer" target="_blank">{t.contact.whatsappAction}</a></li>}
            {settings.email && <li><span>{t.contact.email}</span><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
          </ul>
          <Link href={`/${locale}/contact`} className="button button-gold">{t.home.contact}</Link>
        </div>
      </section>
    </>
  );
}
