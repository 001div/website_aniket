"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/api";

type Labels = { open: string; close: string; previous: string; next: string; of: string };

export function PhotoGrid({ photos, labels }: { photos: Photo[]; labels: Labels }) {
  const [current, setCurrent] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const step = useCallback(
    (by: number) => setCurrent((c) => (c === null ? c : (c + by + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (current !== null && !el.open) el.showModal();
    if (current === null && el.open) el.close();
  }, [current]);

  useEffect(() => {
    if (current === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, step]);

  const photo = current === null ? null : photos[current];

  return (
    <>
      <ul className="photos">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button type="button" onClick={() => setCurrent(i)} aria-label={`${labels.open}: ${p.caption || i + 1}`}>
              <img src={p.image.thumb} width={p.image.width ?? undefined} height={p.image.height ?? undefined} alt={p.image.alt || p.caption} loading="lazy" decoding="async" />
            </button>
            {p.caption && <p>{p.caption}</p>}
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="lightbox" onClose={() => setCurrent(null)} onClick={(e) => e.target === dialog.current && setCurrent(null)}>
        {photo && (
          <figure>
            <img src={photo.image.url} alt={photo.image.alt || photo.caption} />
            <figcaption>
              <span>{photo.caption}</span>
              <span>{(current ?? 0) + 1} {labels.of} {photos.length}</span>
            </figcaption>
          </figure>
        )}
        <div className="lightbox-controls">
          <button type="button" onClick={() => step(-1)}>{labels.previous}</button>
          <button type="button" onClick={() => setCurrent(null)}>{labels.close}</button>
          <button type="button" onClick={() => step(1)}>{labels.next}</button>
        </div>
      </dialog>
    </>
  );
}
