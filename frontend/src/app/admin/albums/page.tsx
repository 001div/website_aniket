"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, type Asset, type Row } from "@/admin/client";
import { ACCEPT } from "@/admin/fields";
import { ResourceManager } from "@/admin/ResourceManager";
import { useAuth } from "@/admin/Shell";

type PhotoRow = Row & { caption_en: string; caption_hi: string; order: number; image_detail: Asset };

function AlbumPhotos({ album, reload }: { album: Row; reload: () => void }) {
  const { can } = useAuth();
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [progress, setProgress] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const canWrite = can("photos", "w");

  const load = useCallback(() => {
    api.get<PhotoRow[]>(`admin/photos?album=${album.id}`).then(setPhotos).catch((e: ApiError) => setErrors([e.message]));
  }, [album.id]);
  useEffect(load, [load]);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const failed: string[] = [];
    let order = photos.reduce((max, p) => Math.max(max, p.order), 0);
    for (const [i, file] of Array.from(files).entries()) {
      setProgress(`Uploading ${i + 1} of ${files.length}`);
      try {
        const asset = await api.upload(file);
        await api.post("admin/photos", { album: album.id, image: asset.id, order: ++order });
      } catch (e) { failed.push(`${file.name}: ${(e as ApiError).fields.file ?? (e as ApiError).message}`); }
    }
    setProgress(""); setErrors(failed); load(); reload();
  }

  async function update(photo: PhotoRow, patch: Partial<PhotoRow>) {
    try { await api.patch(`admin/photos/${photo.id}`, patch); load(); } catch (e) { setErrors([(e as ApiError).message]); }
  }

  async function move(index: number, by: number) {
    const next = [...photos];
    if (!next[index + by]) return;
    [next[index], next[index + by]] = [next[index + by], next[index]];
    try {
      await Promise.all(next.map((p, i) => (p.order === i ? null : api.patch(`admin/photos/${p.id}`, { order: i }))));
    } catch (e) { setErrors([(e as ApiError).message]); }
    load();
  }

  async function remove(photo: PhotoRow) {
    try { await api.delete(`admin/photos/${photo.id}`); load(); reload(); } catch (e) { setErrors([(e as ApiError).message]); }
  }

  return (
    <section className="a-panel">
      <div className="a-head">
        <div><h2>Photographs in this album ({photos.length})</h2><p>The first photograph is used as the cover unless you choose one above.</p></div>
        {canWrite && <label className="a-btn a-btn-primary">{progress || "Add photographs"}<input type="file" hidden multiple accept={ACCEPT.image} disabled={!!progress} onChange={(e) => { add(e.target.files); e.target.value = ""; }} /></label>}
      </div>
      {errors.map((m) => <p key={m} className="a-error" role="alert">{m}</p>)}
      {photos.length === 0 ? <p className="a-note">No photographs yet. Add several at once with “Add photographs”.</p> : (
        <ul className="a-photos">
          {photos.map((p, i) => (
            <li key={p.id}>
              <img src={p.image_detail.thumb_url ?? p.image_detail.url} alt="" loading="lazy" />
              <div>
                <input aria-label="Caption (English)" placeholder="Caption (English)" defaultValue={p.caption_en} maxLength={300} disabled={!canWrite} onBlur={(e) => e.target.value !== p.caption_en && update(p, { caption_en: e.target.value })} />
                <input aria-label="Caption (Hindi)" placeholder="कैप्शन (हिन्दी)" lang="hi" defaultValue={p.caption_hi} maxLength={300} disabled={!canWrite} onBlur={(e) => e.target.value !== p.caption_hi && update(p, { caption_hi: e.target.value })} />
                {canWrite && (
                  <div className="a-actions">
                    <button type="button" className="a-btn a-btn-small" disabled={i === 0} onClick={() => move(i, -1)}>Move earlier</button>
                    <button type="button" className="a-btn a-btn-small" disabled={i === photos.length - 1} onClick={() => move(i, 1)}>Move later</button>
                    {can("photos", "d") && <button type="button" className="a-btn a-btn-small" onClick={() => remove(p)}>Remove</button>}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AlbumsPage() {
  return (
    <ResourceManager
      resource="albums" title="Photo albums" noun="album" searchable
      intro="Create an album, then add its photographs. Captions are saved as you leave each box."
      columns={[
        { key: "title_en", label: "Album" },
        { key: "event_date", label: "Date" },
        { key: "photo_count", label: "Photographs" },
        { key: "is_published", label: "Published", render: (r) => (r.is_published ? "Yes" : "No") },
      ]}
      fields={[
        { name: "title", label: "Title", bilingual: true, required: true, maxLength: 200 },
        { name: "description", label: "Description", type: "textarea", bilingual: true },
        { name: "event_date", label: "Date of the event", type: "date", required: true, initial: () => new Date().toISOString().slice(0, 10) },
        { name: "cover", label: "Cover image", type: "media", kind: "image", help: "Optional. The first photograph is used otherwise." },
        { name: "is_published", label: "Show on the website", type: "bool", initial: true },
      ]}
      extra={(row, reload) => <AlbumPhotos key={row.id} album={row} reload={reload} />}
    />
  );
}
