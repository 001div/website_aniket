import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/tiro-devanagari-hindi/400-italic.css";
import "@fontsource-variable/anek-devanagari/wght.css";
import "../globals.css";

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/ui";
import { api } from "@/lib/api";
import { NAV, dict, isLocale, siteUrl } from "@/lib/i18n";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export const viewport: Viewport = { themeColor: "#0A259E" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { settings } = await api.site(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${settings.site_name}${settings.tagline ? ` | ${settings.tagline}` : ""}`, template: `%s | ${settings.site_name}` },
    description: settings.meta_description || settings.tagline,
    openGraph: { siteName: settings.site_name, locale: locale === "hi" ? "hi_IN" : "en_IN", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const t = dict(locale);
  const { settings, announcements } = await api.site(locale);
  const social = [
    ["Facebook", settings.facebook_url], ["X", settings.x_url], ["Instagram", settings.instagram_url], ["YouTube", settings.youtube_url],
  ].filter(([, url]) => url);
  const link = (url: string) => (url.startsWith("/") ? `/${locale}${url}` : url);

  return (
    <html lang={locale}>
      <body>
        <a href="#main" className="skip">{t.skip}</a>
        {announcements.length > 0 && (
          <aside className="notice">
            <div className="wrap">
              {announcements.slice(0, 1).map((a) =>
                a.link_url ? <Link key={a.id} href={link(a.link_url)}>{a.text}</Link> : <p key={a.id}>{a.text}</p>,
              )}
            </div>
          </aside>
        )}
        <Header locale={locale} t={t} siteName={settings.site_name} logoUrl={settings.logo?.thumb ?? null} />
        <main id="main">{children}</main>
        <footer className="footer">
          <div className="wrap footer-grid">
            <div>
              <p className="footer-name">{settings.site_name}</p>
              {settings.tagline && <p>{settings.tagline}</p>}
              {settings.address && <address>{settings.address}</address>}
            </div>
            <nav aria-label={t.footer.pages}>
              <h2>{t.footer.pages}</h2>
              <ul className="footer-pages">
                {NAV.map((key) => (
                  <li key={key}><Link href={`/${locale}/${key}`}>{t.nav[key]}</Link></li>
                ))}
              </ul>
            </nav>
            <div>
              <h2>{t.footer.reach}</h2>
              <ul>
                {settings.phone && <li><a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a></li>}
                {settings.whatsapp && <li><a href={`https://wa.me/${settings.whatsapp}`} rel="noopener noreferrer" target="_blank">{t.contact.whatsapp}</a></li>}
                {settings.email && <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
              </ul>
              {social.length > 0 && (
                <>
                  <h2>{t.footer.follow}</h2>
                  <ul className="footer-social">
                    {social.map(([name, url]) => (
                      <li key={name}><a href={url} rel="noopener noreferrer me" target="_blank">{name}</a></li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
          <div className="wrap footer-base">
            <p>© {new Date().getFullYear()} {settings.site_name}. {t.footer.rights}</p>
          </div>
        </footer>
        <JsonLd
          nonce={nonce}
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: settings.site_name,
            url: `${siteUrl()}/${locale}`,
            logo: settings.logo?.url,
            email: settings.email || undefined,
            telephone: settings.phone || undefined,
            address: settings.address || undefined,
            sameAs: social.map(([, url]) => url),
          }}
        />
      </body>
    </html>
  );
}
