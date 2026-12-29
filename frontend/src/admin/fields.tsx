"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api, ApiError, fileSize, type Asset, type Paged } from "./client";

export type Option = { value: string | number; label: string };
export type Values = Record<string, unknown>;
export type Field = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "markdown" | "bool" | "select" | "date" | "datetime" | "number" | "media" | "email" | "password" | "highlights";
  /** Renders two inputs, `<name>_en` and `<name>_hi`. */
  bilingual?: boolean;
  required?: boolean;
  help?: string;
  options?: Option[];
  kind?: Asset["kind"];
  showIf?: (values: Values) => boolean;
  initial?: unknown;
  maxLength?: number;
};

const toLocalInput = (iso: unknown) => {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function initialValues(fields: Field[]): Values {
  const v: Values = {};
  for (const f of fields) {
    const empty = f.type === "bool" ? false : f.type === "media" || f.type === "select" || f.type === "date" || f.type === "datetime" ? null : f.type === "highlights" ? [] : "";
    const initial = typeof f.initial === "function" ? (f.initial as () => unknown)() : f.initial;
    if (f.bilingual) (v[`${f.name}_en`] = ""), (v[`${f.name}_hi`] = "");
    else v[f.name] = initial ?? empty;
  }
  return v;
}

type FormProps = { fields: Field[]; values: Values; errors: Record<string, string>; onChange: (name: string, value: unknown) => void; disabled?: boolean };

export function FormFields({ fields, values, errors, onChange, disabled }: FormProps) {
  return (
    <fieldset className="a-fields" disabled={disabled}>
      {fields.filter((f) => !f.showIf || f.showIf(values)).map((f) =>
        f.bilingual ? (
          <div key={f.name} className="a-pair">
            <Control field={{ ...f, name: `${f.name}_en`, label: `${f.label} (English)` }} values={values} errors={errors} onChange={onChange} lang="en" />
            <Control field={{ ...f, name: `${f.name}_hi`, label: `${f.label} (हिन्दी)`, required: false, help: undefined }} values={values} errors={errors} onChange={onChange} lang="hi" />
          </div>
        ) : (
          <Control key={f.name} field={f} values={values} errors={errors} onChange={onChange} />
        ),
      )}
    </fieldset>
  );
}

function Control({ field: f, values, errors, onChange, lang }: Omit<FormProps, "fields"> & { field: Field; lang?: string }) {
  const id = `f-${f.name}`;
  const value = values[f.name];
  const text = value == null ? "" : String(value);
  const set = (v: unknown) => onChange(f.name, v);
  const common = { id, lang, required: f.required, "aria-invalid": !!errors[f.name], maxLength: f.maxLength };
  let input: React.ReactNode;

  switch (f.type) {
    case "bool":
      return (
        <div className="a-field a-check">
          <input id={id} type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
          <label htmlFor={id}>{f.label}</label>
          {f.help && <p className="a-help">{f.help}</p>}
        </div>
      );
    case "textarea":
      input = <textarea {...common} rows={3} value={text} onChange={(e) => set(e.target.value)} />;
      break;
    case "markdown":
      input = <MarkdownInput {...common} value={text} onChange={set} />;
      break;
    case "select":
      input = (
        <select {...common} value={text} onChange={(e) => set(e.target.value === "" ? null : e.target.value)}>
          {!f.required && <option value="">None</option>}
          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "datetime":
      input = <input {...common} type="datetime-local" value={toLocalInput(value)} onChange={(e) => set(e.target.value ? new Date(e.target.value).toISOString() : null)} />;
      break;
    case "date":
      input = <input {...common} type="date" value={text} onChange={(e) => set(e.target.value || null)} />;
      break;
    case "number":
      input = <input {...common} type="number" min={0} value={text} onChange={(e) => set(e.target.value === "" ? 0 : Number(e.target.value))} />;
      break;
    case "media":
      input = <MediaInput kind={f.kind ?? "image"} value={(value as number | null) ?? null} detail={(values[`${f.name}_detail`] as Asset | null) ?? null} onChange={(asset) => { onChange(f.name, asset?.id ?? null); onChange(`${f.name}_detail`, asset); }} />;
      break;
    case "highlights":
      input = <HighlightsInput value={(value as Highlight[]) ?? []} onChange={set} />;
      break;
    default:
      input = <input {...common} type={f.type ?? "text"} value={text} onChange={(e) => set(e.target.value)} autoComplete={f.type === "password" ? "new-password" : "off"} />;
  }

  return (
    <div className="a-field">
      <label htmlFor={id}>{f.label}{f.required && <span aria-hidden="true"> *</span>}</label>
      {input}
      {f.help && <p className="a-help">{f.help}</p>}
      {errors[f.name] && <p className="a-error">{errors[f.name]}</p>}
    </div>
  );
}

function MarkdownInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void; id: string; lang?: string }) {
  const [preview, setPreview] = useState(false);
  return (
    <div className="a-md">
      <div className="a-md-bar">
        <span>Formatting: ## Heading, **bold**, *italic*, - list item, &gt; quote, [link text](https://…)</span>
        <button type="button" className="a-btn a-btn-small" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
      </div>
      {preview ? (
        <div className="a-md-preview" lang={rest.lang}><ReactMarkdown disallowedElements={["img", "script", "iframe"]}>{value || "*Nothing to preview yet.*"}</ReactMarkdown></div>
      ) : (
        <textarea {...rest} rows={14} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

type Highlight = { value: string; label_en: string; label_hi: string };
function HighlightsInput({ value, onChange }: { value: Highlight[]; onChange: (v: Highlight[]) => void }) {
  const edit = (i: number, key: keyof Highlight, v: string) => onChange(value.map((h, n) => (n === i ? { ...h, [key]: v } : h)));
  return (
    <div className="a-highlights">
      {value.map((h, i) => (
        <div key={i}>
          <input aria-label="Figure" placeholder="1,200" value={h.value} onChange={(e) => edit(i, "value", e.target.value)} />
          <input aria-label="Label (English)" placeholder="health camps held" value={h.label_en} onChange={(e) => edit(i, "label_en", e.target.value)} />
          <input aria-label="Label (Hindi)" lang="hi" placeholder="स्वास्थ्य शिविर" value={h.label_hi} onChange={(e) => edit(i, "label_hi", e.target.value)} />
          <button type="button" className="a-btn a-btn-small" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove</button>
        </div>
      ))}
      {value.length < 6 && <button type="button" className="a-btn a-btn-small" onClick={() => onChange([...value, { value: "", label_en: "", label_hi: "" }])}>Add a figure</button>}
    </div>
  );
}

function MediaInput({ kind, value, detail, onChange }: { kind: Asset["kind"]; value: number | null; detail: Asset | null; onChange: (a: Asset | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="a-media-input">
      {value && detail ? (
        <>
          {detail.thumb_url ? <img src={detail.thumb_url} alt="" /> : <span className="a-file">{detail.original_name}</span>}
          <button type="button" className="a-btn a-btn-small" onClick={() => setOpen(true)}>Replace</button>
          <button type="button" className="a-btn a-btn-small" onClick={() => onChange(null)}>Remove</button>
        </>
      ) : (
        <button type="button" className="a-btn" onClick={() => setOpen(true)}>Choose {kind}</button>
      )}
      {open && <MediaPicker kind={kind} onClose={() => setOpen(false)} onPick={(a) => { onChange(a); setOpen(false); }} />}
    </div>
  );
}

export const ACCEPT: Record<Asset["kind"], string> = { image: ".jpg,.jpeg,.png,.webp", video: ".mp4,.webm", document: ".pdf,.docx,.xlsx,.pptx" };

export function MediaPicker({ kind, onPick, onClose }: { kind: Asset["kind"]; onPick: (a: Asset) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Asset[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    api.get<Paged<Asset>>(`admin/media?kind=${kind}&page=${page}&page_size=24&q=${encodeURIComponent(q)}`)
      .then((d) => { setItems((prev) => (page === 1 ? d.results : [...prev, ...d.results])); setCount(d.count); })
      .catch((e: ApiError) => setError(e.message));
  }, [kind, page, q]);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError("");
    try { onPick(await api.upload(file)); } catch (e) { setError((e as ApiError).fields.file ?? (e as ApiError).message); }
    setBusy(false);
  }

  return (
    <dialog ref={ref} className="a-dialog a-dialog-wide" onClose={onClose}>
      <div className="a-dialog-head">
        <h2>Choose {kind}</h2>
        <button type="button" className="a-btn a-btn-small" onClick={onClose}>Close</button>
      </div>
      <div className="a-toolbar">
        <label className="a-btn a-btn-primary">{busy ? "Uploading" : `Upload new ${kind}`}<input type="file" hidden accept={ACCEPT[kind]} disabled={busy} onChange={(e) => upload(e.target.files?.[0])} /></label>
        <input type="search" placeholder="Search by file name" aria-label="Search media" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
      </div>
      {error && <p className="a-error" role="alert">{error}</p>}
      {items.length === 0 ? <p className="a-note">No {kind}s uploaded yet. Upload one to use it here.</p> : (
        <ul className={kind === "image" ? "a-grid" : "a-list"}>
          {items.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onPick(a)}>
                {a.thumb_url ? <img src={a.thumb_url} alt={a.alt_en || a.original_name} loading="lazy" /> : <span>{a.original_name} ({fileSize(a.size)})</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length < count && <button type="button" className="a-btn" onClick={() => setPage(page + 1)}>Show more</button>}
    </dialog>
  );
}

export function Confirm({ title, body, action, onConfirm, onCancel }: { title: string; body: string; action: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="a-dialog" onClose={onCancel}>
      <h2>{title}</h2>
      <p>{body}</p>
      <div className="a-actions">
        <button type="button" className="a-btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="a-btn a-btn-danger" onClick={onConfirm}>{action}</button>
      </div>
    </dialog>
  );
}
