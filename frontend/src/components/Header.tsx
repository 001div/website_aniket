"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV, type Dict, type Locale } from "@/lib/i18n";

type Props = { locale: Locale; t: Dict; siteName: string; logoUrl: string | null };


export function Header({ locale, t, siteName, logoUrl }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rest = pathname.replace(/^\/(en|hi)/, "") || "";
  const other: Locale = locale === "en" ? "hi" : "en";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="masthead">
      <div className="wrap masthead-row">
        <Link href={`/${locale}`} className="brand">
          {logoUrl ? <img src={logoUrl} alt="" className="brand-logo" /> : <span className="brand-mark" aria-hidden="true" />}
          <span>{siteName}</span>
        </Link>
        <nav id="site-nav" className={open ? "nav nav-open" : "nav"} aria-label={t.menu}>
          <ul>
            {NAV.map((key) => {
              const active = rest === `/${key}` || rest.startsWith(`/${key}/`);
              return (
                <li key={key}>
                  <Link href={`/${locale}/${key}`} aria-current={active ? "page" : undefined}>
                    {t.nav[key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Link href={`/${other}${rest}`} className="lang" hrefLang={other} lang={other} aria-label={t.switchLabel}>
          {t.switchTo}
        </Link>
        <button type="button" className="menu-button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          {open ? t.close : t.menu}
        </button>
      </div>
    </header>
  );
}
