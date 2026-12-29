"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dict } from "@/lib/i18n";

export default function NotFound() {
  const locale = usePathname().startsWith("/hi") ? "hi" : "en";
  const t = dict(locale).notFound;
  return (
    <div className="wrap section message">
      <h1>{t.title}</h1>
      <p>{t.body}</p>
      <Link href={`/${locale}`} className="button">{t.home}</Link>
    </div>
  );
}
