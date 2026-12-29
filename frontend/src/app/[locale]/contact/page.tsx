import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { PageHead } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.contact.title, description: t.contact.intro, alternates: alternates(locale, "/contact") };
}

export default async function ContactPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const { settings: s } = await api.site(locale);
  const c = t.contact;

  return (
    <>
      <PageHead title={c.title} intro={c.intro} />
      <div className="wrap section contact-layout">
        <dl className="contact-list">
          {s.phone && <div><dt>{c.phone}</dt><dd><a href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a></dd></div>}
          {s.whatsapp && <div><dt>{c.whatsapp}</dt><dd><a href={`https://wa.me/${s.whatsapp}`} rel="noopener noreferrer" target="_blank">{c.whatsappAction}</a></dd></div>}
          {s.email && <div><dt>{c.email}</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
          {s.address && <div><dt>{c.address}</dt><dd><address>{s.address}</address></dd></div>}
          {s.office_hours && <div><dt>{c.hours}</dt><dd>{s.office_hours}</dd></div>}
        </dl>
        <ContactForm t={c} locale={locale} />
      </div>
    </>
  );
}
