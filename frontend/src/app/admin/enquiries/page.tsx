"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError, when, type Paged, type Row } from "@/admin/client";
import { Confirm } from "@/admin/fields";
import { Forbidden, useAuth } from "@/admin/Shell";

type Enquiry = Row & {
  name: string; email: string; phone: string; subject: string; message: string; language: string;
  status: string; internal_notes: string; handled_by_name: string; created_at: string;
};
const STATUS: [string, string][] = [["new", "New"], ["in_progress", "In progress"], ["resolved", "Resolved"], ["spam", "Spam"]];
const statusName = (s: string) => STATUS.find(([v]) => v === s)?.[1] ?? s;
const PAGE_SIZE = 20;

export default function EnquiriesPage() {
  const { can } = useAuth();
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("new");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Enquiry | null>(null);
  const [deleting, setDeleting] = useState<Enquiry | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const allowed = can("enquiries");

  const load = useCallback(() => {
    api.get<Paged<Enquiry>>(`admin/enquiries?status=${status}&page=${page}&page_size=${PAGE_SIZE}&q=${encodeURIComponent(q)}`)
      .then((d) => { setRows(d.results); setCount(d.count); setError(""); })
      .catch((e: ApiError) => setError(e.message));
  }, [status, page, q]);
  useEffect(() => { if (allowed) load(); }, [load, allowed]);

  if (!allowed) return <Forbidden />;
  const canWrite = can("enquiries", "w");

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!open) return;
    const form = new FormData(e.currentTarget);
    try {
      await api.patch(`admin/enquiries/${open.id}`, { status: form.get("status"), internal_notes: form.get("internal_notes") });
      setNotice(`Updated the enquiry from ${open.name}.`); setOpen(null); load();
    } catch (err) { setError((err as ApiError).message); }
  }

  async function remove() {
    if (!deleting) return;
    try { await api.delete(`admin/enquiries/${deleting.id}`); setNotice(`Deleted the enquiry from ${deleting.name}.`); setOpen(null); load(); }
    catch (e) { setError((e as ApiError).message); }
    setDeleting(null);
  }

  const pages = Math.ceil(count / PAGE_SIZE);
  const wa = (phone: string) => { const d = phone.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };

  return (
    <>
      <div className="a-head">
        <div><h1>{open ? "Enquiry" : "Enquiries"}</h1>{!open && <p>Messages sent through the contact form. New ones are also emailed to the addresses in Website settings.</p>}</div>
        {open && <button type="button" className="a-btn" onClick={() => setOpen(null)}>Back to list</button>}
      </div>
      {notice && <p className="a-notice" role="status">{notice}</p>}
      {error && <p className="a-error" role="alert">{error}</p>}

      {open ? (
        <div className="a-columns">
          <section className="a-panel">
            <h2>{open.subject}</h2>
            <p className="a-help">From {open.name}, {when(open.created_at)}, written in {open.language === "hi" ? "Hindi" : "English"}</p>
            <p className="a-message" lang={open.language}>{open.message}</p>
            <h2>Reply</h2>
            <ul className="a-feed">
              {open.email && <li><a href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`}>Email {open.email}</a></li>}
              {open.phone && <li><a href={`tel:${open.phone.replace(/[^+\d]/g, "")}`}>Call {open.phone}</a></li>}
              {open.phone && <li><a href={`https://wa.me/${wa(open.phone)}`} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a></li>}
            </ul>
          </section>
          <form className="a-panel a-form" onSubmit={save}>
            <h2>Follow-up</h2>
            <div className="a-field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue={open.status} disabled={!canWrite}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
            <div className="a-field">
              <label htmlFor="notes">Internal notes</label>
              <textarea id="notes" name="internal_notes" rows={6} defaultValue={open.internal_notes} disabled={!canWrite} />
              <p className="a-help">Only administrators see these notes.{open.handled_by_name && ` Last handled by ${open.handled_by_name}.`}</p>
            </div>
            <div className="a-actions">
              {can("enquiries", "d") && <button type="button" className="a-btn a-btn-danger" onClick={() => setDeleting(open)}>Delete enquiry</button>}
              {canWrite && <button type="submit" className="a-btn a-btn-primary">Save follow-up</button>}
            </div>
          </form>
        </div>
      ) : (
        <>
          <div className="a-toolbar">
            <div className="a-tabs" role="tablist">
              {STATUS.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={v === status} onClick={() => { setStatus(v); setPage(1); }}>{l}</button>)}
            </div>
            <input type="search" placeholder="Search name, subject, email or phone" aria-label="Search enquiries" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} />
          </div>
          {rows.length === 0 ? <p className="a-note">{q ? "No enquiries match this search." : `No enquiries marked “${statusName(status)}”.`}</p> : (
            <div className="a-table-wrap">
              <table className="a-table">
                <thead><tr><th scope="col">Subject</th><th scope="col">From</th><th scope="col">Contact</th><th scope="col">Received</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><button type="button" className="a-link" onClick={() => { setOpen(r); setNotice(""); }}>{r.subject}</button></td>
                      <td>{r.name}</td>
                      <td>{r.email || r.phone}</td>
                      <td>{when(r.created_at)}</td>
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
      {deleting && <Confirm title="Delete this enquiry?" body={`The message from ${deleting.name} will be removed permanently.`} action="Delete enquiry" onConfirm={remove} onCancel={() => setDeleting(null)} />}
    </>
  );
}
