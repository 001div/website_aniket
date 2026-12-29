"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError, fileSize, when, type Asset, type Paged } from "@/admin/client";
import { ACCEPT, Confirm } from "@/admin/fields";
import { Forbidden, useAuth } from "@/admin/Shell";

const KINDS: Asset["kind"][] = ["image", "video", "document"];
const PAGE_SIZE = 24;

export default function MediaPage() {
  const { can } = useAuth();
  const [kind, setKind] = useState<Asset["kind"]>("image");
  const [items, setItems] = useState<Asset[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Asset | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const allowed = can("media");

  const load = useCallback(() => {
    api.get<Paged<Asset>>(`admin/media?kind=${kind}&page=${page}&page_size=${PAGE_SIZE}&q=${encodeURIComponent(q)}`)
      .then((d) => { setItems(d.results); setCount(d.count); })
      .catch((e: ApiError) => setErrors([e.message]));
  }, [kind, page, q]);
  useEffect(() => { if (allowed) load(); }, [load, allowed]);

  if (!allowed) return <Forbidden />;

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const failed: string[] = [];
    let done = 0;
    for (const file of Array.from(files)) {
      setProgress(`Uploading ${done + 1} of ${files.length}`);
      try { await api.upload(file); done++; } catch (e) { failed.push(`${file.name}: ${(e as ApiError).fields.file ?? (e as ApiError).message}`); }
    }
    setProgress(""); setErrors(failed);
    setNotice(done ? `Uploaded ${done} file${done === 1 ? "" : "s"}.` : "");
    setPage(1); load();
  }

  async function saveAlt(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const form = new FormData(e.currentTarget);
    try {
      await api.patch(`admin/media/${selected.id}`, { alt_en: form.get("alt_en"), alt_hi: form.get("alt_hi") });
      setNotice("Saved description."); setSelected(null); load();
    } catch (err) { setErrors([(err as ApiError).message]); }
  }

  async function remove() {
    if (!deleting) return;
    try { await api.delete(`admin/media/${deleting.id}`); setNotice(`Deleted ${deleting.original_name}.`); setSelected(null); load(); }
    catch (e) { setErrors([(e as ApiError).message]); }
    setDeleting(null);
  }

  const pages = Math.ceil(count / PAGE_SIZE);

  return (
    <>
      <div className="a-head">
        <div><h1>Media library</h1><p>Every uploaded image, video and document. Images are resized and stripped of location data automatically.</p></div>
        {can("media", "w") && (
          <label className="a-btn a-btn-primary">{progress || `Upload ${kind}s`}<input type="file" hidden multiple accept={ACCEPT[kind]} disabled={!!progress} onChange={(e) => { upload(e.target.files); e.target.value = ""; }} /></label>
        )}
      </div>
      {notice && <p className="a-notice" role="status">{notice}</p>}
      {errors.map((m) => <p key={m} className="a-error" role="alert">{m}</p>)}
      <div className="a-toolbar">
        <div className="a-tabs" role="tablist">
          {KINDS.map((k) => <button key={k} type="button" role="tab" aria-selected={k === kind} onClick={() => { setKind(k); setPage(1); setSelected(null); }}>{k[0].toUpperCase() + k.slice(1)}s</button>)}
        </div>
        <input type="search" placeholder="Search by file name" aria-label="Search media" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
      </div>

      {selected && (
        <form className="a-panel a-asset" onSubmit={saveAlt} key={selected.id}>
          {selected.thumb_url && <img src={selected.thumb_url} alt="" />}
          <div>
            <h2>{selected.original_name}</h2>
            <p className="a-help">{fileSize(selected.size)}{selected.width ? `, ${selected.width} × ${selected.height} pixels` : ""}, uploaded {when(selected.created_at)}. <a href={selected.url} target="_blank" rel="noopener">Open file</a></p>
            <div className="a-pair">
              <div className="a-field"><label htmlFor="alt_en">Description for screen readers (English)</label><input id="alt_en" name="alt_en" defaultValue={selected.alt_en} maxLength={200} /></div>
              <div className="a-field"><label htmlFor="alt_hi">Description (हिन्दी)</label><input id="alt_hi" name="alt_hi" lang="hi" defaultValue={selected.alt_hi} maxLength={200} /></div>
            </div>
            <div className="a-actions">
              {can("media", "d") && <button type="button" className="a-btn a-btn-danger" onClick={() => setDeleting(selected)}>Delete file</button>}
              <button type="button" className="a-btn" onClick={() => setSelected(null)}>Close</button>
              {can("media", "w") && <button type="submit" className="a-btn a-btn-primary">Save description</button>}
            </div>
          </div>
        </form>
      )}

      {items.length === 0 ? <p className="a-note">{q ? "No files match this search." : `No ${kind}s uploaded yet.`}</p> : (
        <ul className={kind === "image" ? "a-grid" : "a-list"}>
          {items.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => { setSelected(a); window.scrollTo({ top: 0 }); }} aria-pressed={selected?.id === a.id}>
                {a.thumb_url ? <img src={a.thumb_url} alt={a.alt_en || a.original_name} loading="lazy" /> : <span>{a.original_name} ({fileSize(a.size)})</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="a-pager">
          <button type="button" className="a-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="a-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {deleting && <Confirm title="Delete this file?" body={`${deleting.original_name} will be removed permanently. Files still used on the site cannot be deleted.`} action="Delete file" onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}
