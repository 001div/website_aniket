import type { Metadata } from "next";
import { headers } from "next/headers";
import { JsonLd, Picture, Prose } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates, formatDate, siteUrl } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  const p = await api.profile(locale);
  return {
    title: `${t.about.title}: ${p.name}`,
    description: p.intro.slice(0, 200),
    alternates: alternates(locale, "/about"),
    openGraph: { type: "profile", images: p.portrait ? [p.portrait.url] : undefined },
  };
}

export default async function AboutPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const p = await api.profile(locale);
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <>
      <section className="about-head">
        <div className="wrap about-grid">
          <div>
            <h1>{p.name}</h1>
            {p.designation && <p className="about-role">{p.designation}</p>}
            {p.intro && <p className="about-intro">{p.intro}</p>}
          </div>
          {p.portrait && <Picture media={p.portrait} sizes="(min-width: 60rem) 24rem, 80vw" className="about-portrait" eager />}
        </div>
      </section>

      {p.highlights.length > 0 && (
        <div className="wrap">
          <dl className="figures figures-wide">
            {p.highlights.map((h) => (
              <div key={h.label}><dt>{h.label}</dt><dd>{h.value}</dd></div>
            ))}
          </dl>
        </div>
      )}

      {(p.mission || p.vision) && (
        <section className="wrap section purpose">
          {p.mission && <div><h2>{t.about.mission}</h2><p>{p.mission}</p></div>}
          {p.vision && <div><h2>{t.about.vision}</h2><p>{p.vision}</p></div>}
        </section>
      )}

      {p.biography && (
        <section className="wrap section article">
          <h2>{t.about.biography}</h2>
          <Prose>{p.biography}</Prose>
          <p className="article-foot">{t.about.updated}: {formatDate(p.updated_at, locale)}</p>
        </section>
      )}

      <JsonLd
        nonce={nonce}
        data={{
          "@context": "https://schema.org", "@type": "ProfilePage",
          mainEntity: { "@type": "Person", name: p.name, jobTitle: p.designation, description: p.intro, image: p.portrait?.url, url: `${siteUrl()}/${locale}/about` },
        }}
      />
    </>
  );
}
