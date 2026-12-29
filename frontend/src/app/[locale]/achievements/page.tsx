import type { Metadata } from "next";
import { Empty, PageHead, Picture } from "@/components/ui";
import { api } from "@/lib/api";
import { alternates, formatDate } from "@/lib/i18n";
import { setup, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { locale, t } = await setup(props);
  return { title: t.achievements.title, description: t.achievements.intro, alternates: alternates(locale, "/achievements") };
}

export default async function AchievementsPage(props: PageProps) {
  const { locale, t } = await setup(props);
  const items = await api.achievements(locale);

  return (
    <>
      <PageHead title={t.achievements.title} intro={t.achievements.intro} />
      <div className="wrap section">
        {items.length === 0 ? (
          <Empty>{t.achievements.none}</Empty>
        ) : (
          <ol className="honours">
            {items.map((a) => (
              <li key={a.id}>
                <time dateTime={a.date} title={formatDate(a.date, locale)}>{a.date.slice(0, 4)}</time>
                <div>
                  <h2>{a.title}</h2>
                  {a.issuer && <p className="honours-issuer">{t.achievements.from}: {a.issuer}</p>}
                  {a.description && <p>{a.description}</p>}
                </div>
                {a.image && <Picture media={a.image} sizes="(min-width: 60rem) 16rem, 100vw" />}
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
