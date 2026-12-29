"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError, type Paged, type Row } from "./client";
import { Confirm, FormFields, initialValues, type Field, type Option, type Values } from "./fields";
import { Forbidden, useAuth } from "./Shell";

export type Column = { key: string; label: string; render?: (row: Row) => ReactNode };
type Filter = { name: string; label: string; options: Option[] };

type Props = {
  /** API path under /api/v1/admin/, also the default permission key. */
  resource: string;
  permission?: string;
  title: string;
  /** Singular noun for buttons and messages, e.g. "post". */
  noun: string;
  intro?: string;
  columns: Column[];
  fields: Field[];
  filters?: Filter[];
  searchable?: boolean;
  /** Extra panel shown under the form when editing an existing item. */
  extra?: (row: Row, reload: () => void) => ReactNode;
  /** Label for a row in confirmations; defaults to title_en / name_en. */
  rowLabel?: (row: Row) => string;
};

const PAGE_SIZE = 20;
const defaultLabel = (row: Row) => String(row.title_en ?? row.name_en ?? row.text_en ?? row.full_name ?? `#${row.id}`);

export function ResourceManager(props: Props) {
  const { resource, title, noun, columns, fields, filters = [], searchable, extra } = props;
  const permission = props.permission ?? resource;
  const label = props.rowLabel ?? defaultLabel;
  const { can } = useAuth();

  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  const load = useCallback(async () => {
    const query = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
    if (q) query.set("q", q);
    for (const [k, v] of Object.entries(filter)) if (v) query.set(k, v);
    try {
      const data = await api.get<Paged<Row> | Row[]>(`admin/${resource}?${query}`);
      if (Array.isArray(data)) { setRows(data); setCount(data.length); } else { setRows(data.results); setCount(data.count); }
      setFailure("");
    } catch (e) {
      setFailure((e as ApiError).message);
    }
    setLoading(false);
  }, [resource, page, q, filter]);

  useEffect(() => {
    if (can(permission)) load();
  }, [load, can, permission]);

  if (!can(permission)) return <Forbidden />;
  const canWrite = can(permission, "w");
  const canDelete = can(permission, "d");

  function open(row: Row | "new") {
    setEditing(row);
    setValues(row === "new" ? initialValues(fields) : { ...initialValues(fields), ...row });
    setErrors({});
    setNotice("");
    window.scrollTo({ top: 0 });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    // Send only declared fields; `_detail` and other read-only keys stay out.
    const body: Values = {};
    for (const f of fields) {
      if (f.showIf && !f.showIf(values)) continue;
      if (f.bilingual) { body[`${f.name}_en`] = values[`${f.name}_en`]; body[`${f.name}_hi`] = values[`${f.name}_hi`]; }
      else if (!(f.type === "password" && !values[f.name])) body[f.name] = values[f.name];
    }
    try {
      const saved = editing === "new" ? await api.post<Row>(`admin/${resource}`, body) : await api.patch<Row>(`admin/${resource}/${(editing as Row).id}`, body);
      setNotice(editing === "new" ? `Created ${noun} “${label(saved)}”.` : `Saved changes to “${label(saved)}”.`);
      // Stay on a newly created item when it has an extra panel (e.g. add photos to a new album).
      if (editing === "new" && extra) open(saved); else setEditing(null);
      await load();
    } catch (err) {
      const e2 = err as ApiError;
      setErrors({ ...e2.fields, _: e2.status === 400 ? "Some fields need attention. Nothing was saved." : e2.message });
    }
    setSaving(false);
  }

  async function remove() {
    if (!deleting) return;
    try {
      await api.delete(`admin/${resource}/${deleting.id}`);
      setNotice(`Deleted “${label(deleting)}”.`);
      setEditing(null);
      await load();
    } catch (e) {
      setFailure((e as ApiError).message);
    }
    setDeleting(null);
  }

  const pages = Math.ceil(count / PAGE_SIZE);

  return (
    <>
      <div className="a-head">
        <div>
          <h1>{editing ? (editing === "new" ? `New ${noun}` : `Edit ${noun}`) : title}</h1>
          {!editing && props.intro && <p>{props.intro}</p>}
        </div>
        {editing ? <button type="button" className="a-btn" onClick={() => setEditing(null)}>Back to list</button>
          : canWrite && <button type="button" className="a-btn a-btn-primary" onClick={() => open("new")}>New {noun}</button>}
      </div>
      {notice && <p className="a-notice" role="status">{notice}</p>}
      {failure && <p className="a-error" role="alert">{failure}</p>}

      {editing ? (
        <>
          <form onSubmit={save} className="a-form">
            <FormFields fields={fields} values={values} errors={errors} disabled={!canWrite || saving} onChange={(name, value) => setValues((v) => ({ ...v, [name]: value }))} />
            {errors._ && <p className="a-error" role="alert">{errors._}</p>}
            <div className="a-actions">
              {editing !== "new" && canDelete && <button type="button" className="a-btn a-btn-danger" onClick={() => setDeleting(editing)}>Delete {noun}</button>}
              <button type="button" className="a-btn" onClick={() => setEditing(null)}>Cancel</button>
              {canWrite && <button type="submit" className="a-btn a-btn-primary" disabled={saving}>{saving ? "Saving" : editing === "new" ? `Create ${noun}` : "Save changes"}</button>}
            </div>
          </form>
          {editing !== "new" && extra?.(editing, load)}
        </>
      ) : (
        <>
          {(searchable || filters.length > 0) && (
            <div className="a-toolbar">
              {searchable && <input type="search" placeholder={`Search ${title.toLowerCase()}`} aria-label={`Search ${title}`} value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />}
              {filters.map((f) => (
                <select key={f.name} aria-label={f.label} value={filter[f.name] ?? ""} onChange={(e) => { setPage(1); setFilter({ ...filter, [f.name]: e.target.value }); }}>
                  <option value="">{f.label}: all</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ))}
            </div>
          )}
          {loading ? <p className="a-note">Loading</p> : rows.length === 0 ? (
            <p className="a-note">{q || Object.values(filter).some(Boolean) ? `No ${title.toLowerCase()} match this search.` : `Nothing here yet.${canWrite ? ` Use “New ${noun}” to add the first one.` : ""}`}</p>
          ) : (
            <div className="a-table-wrap">
              <table className="a-table">
                <thead><tr>{columns.map((c) => <th key={c.key} scope="col">{c.label}</th>)}<th /></tr></thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      {columns.map((c, i) => (
                        <td key={c.key}>
                          {i === 0 ? <button type="button" className="a-link" onClick={() => open(row)}>{c.render ? c.render(row) : String(row[c.key] ?? "")}</button> : c.render ? c.render(row) : String(row[c.key] ?? "")}
                        </td>
                      ))}
                      <td className="a-row-actions">
                        {canDelete && <button type="button" className="a-btn a-btn-small" onClick={() => setDeleting(row)}>Delete</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="a-pager">
              <button type="button" className="a-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button type="button" className="a-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {deleting && <Confirm title={`Delete this ${noun}?`} body={`“${label(deleting)}” will be removed permanently. This cannot be undone.`} action={`Delete ${noun}`} onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}

/** Form for a single-record resource (website settings, profile). */
export function SingletonForm({ resource, title, intro, fields }: { resource: string; title: string; intro?: string; fields: Field[] }) {
  const { can } = useAuth();
  const [values, setValues] = useState<Values | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const allowed = can(resource);

  useEffect(() => {
    if (allowed) api.get<Values>(`admin/${resource}`).then(setValues).catch((e: ApiError) => setErrors({ _: e.message }));
  }, [resource, allowed]);

  if (!allowed) return <Forbidden />;
  const canWrite = can(resource, "w");

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!values) return;
    setSaving(true); setErrors({}); setNotice("");
    const body: Values = {};
    for (const f of fields) {
      if (f.bilingual) { body[`${f.name}_en`] = values[`${f.name}_en`]; body[`${f.name}_hi`] = values[`${f.name}_hi`]; } else body[f.name] = values[f.name];
    }
    try {
      setValues(await api.patch<Values>(`admin/${resource}`, body));
      setNotice("Saved. The public site updates within a minute.");
    } catch (err) {
      const e2 = err as ApiError;
      setErrors({ ...e2.fields, _: e2.status === 400 ? "Some fields need attention. Nothing was saved." : e2.message });
    }
    setSaving(false);
  }

  return (
    <>
      <div className="a-head"><div><h1>{title}</h1>{intro && <p>{intro}</p>}</div></div>
      {notice && <p className="a-notice" role="status">{notice}</p>}
      {!values ? <p className="a-note">{errors._ ?? "Loading"}</p> : (
        <form onSubmit={save} className="a-form">
          <FormFields fields={fields} values={values} errors={errors} disabled={!canWrite || saving} onChange={(name, value) => setValues((v) => ({ ...v, [name]: value }))} />
          {errors._ && <p className="a-error" role="alert">{errors._}</p>}
          {canWrite && <div className="a-actions"><button type="submit" className="a-btn a-btn-primary" disabled={saving}>{saving ? "Saving" : "Save changes"}</button></div>}
        </form>
      )}
    </>
  );
}
