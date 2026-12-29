"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Banner } from "@/lib/api";

/** Homepage banners. Cross-fades every 7 seconds; pauses on hover/focus and for reduced motion. */
export function BannerStage({ banners, locale }: { banners: Banner[]; locale: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || banners.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % banners.length), 7000);
    return () => clearInterval(timer);
  }, [paused, banners.length]);

  const href = (url: string) => (url.startsWith("/") ? `/${locale}${url}` : url);

  return (
    <div
      className="stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {banners.map((b, i) => (
        <div key={b.id} className={i === index ? "stage-slide stage-current" : "stage-slide"} aria-hidden={i !== index}>
          <img
            src={b.image.url}
            srcSet={`${b.image.thumb} 720w, ${b.image.url} ${b.image.width ?? 1600}w`}
            sizes="(min-width: 80rem) 76rem, 100vw"
            alt={b.image.alt}
            loading={i === 0 ? "eager" : "lazy"}
          />
          <div className="stage-caption">
            <p className="stage-title">{b.title}</p>
            {b.subtitle && <p>{b.subtitle}</p>}
            {b.link_url && (
              <Link href={href(b.link_url)} tabIndex={i === index ? 0 : -1}>
                {b.link_label || b.title}
              </Link>
            )}
          </div>
        </div>
      ))}
      {banners.length > 1 && (
        <div className="stage-dots">
          {banners.map((b, i) => (
            <button key={b.id} type="button" aria-label={b.title} aria-current={i === index} onClick={() => setIndex(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
