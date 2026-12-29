"use client";

import { usePathname } from "next/navigation";
import { dict } from "@/lib/i18n";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = dict(usePathname().startsWith("/hi") ? "hi" : "en").error;
  return (
    <div className="wrap section message">
      <h1>{t.title}</h1>
      <p>{t.body}</p>
      <button type="button" className="button" onClick={reset}>{t.retry}</button>
    </div>
  );
}
