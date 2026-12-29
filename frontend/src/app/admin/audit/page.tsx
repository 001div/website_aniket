"use client";

import { useEffect, useState } from "react";
import { api, ApiError, when, type Paged, type Row } from "@/admin/client";
import { Forbidden, useAuth } from "@/admin/Shell";

const ACTIONS: Record<string, string> = {
  login: "Signed in", login_failed: "Failed sign-in", mfa_failed: "Wrong verification code", mfa_enabled: "Set up two-step verification",
  mfa_reset: "Reset two-step verification", password_changed: "Changed password", create: "Created", update: "Edited",
  delete: "Deleted", publish: "Published", upload: "Uploaded",
};
const PAGE_SIZE = 40;

export default function AuditPage() {
  const { can } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [error, setError] = useState("");
  const allowed = can("audit");

  useEffect(() => {
    if (!allowed) return;
    api.get<Paged<Row>>(`admin/audit?page=${page}&page_size=${PAGE_SIZE}&action=${action}`)
      .then((d) => { setRows(d.results); setCount(d.count); })
      .catch((e: ApiError) => setError(e.message));
  }, [page, action, allowed]);

  if (!allowed) return <Forbidden />;
  const pages = Math.ceil(count / PAGE_SIZE);

  return (
    <>
      <div className="a-head"><div><h1>Activity log</h1><p>Every sign-in and every change made in this panel. Entries cannot be edited or deleted.</p></div></div>
      {error && <p className="a-error" role="alert">{error}</p>}
      <div className="a-toolbar">
        <select aria-label="Filter by action" value={action} onChange={(e) => { setPage(1); setAction(e.target.value); }}>
          <option value="">All activity</option>
          {Object.entries(ACTIONS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {rows.length === 0 ? <p className="a-note">No activity recorded for this filter.</p> : (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Item</th><th scope="col">IP address</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{when(r.created_at as string)}</td>
                  <td>{String(r.actor_email || "Unknown")}</td>
                  <td>{ACTIONS[String(r.action)] ?? String(r.action)}</td>
                  <td>{String(r.summary ?? "")}{r.object_type ? <small> ({String(r.object_type).split(".").pop()})</small> : null}</td>
                  <td>{String(r.ip_address ?? "")}</td>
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
  );
}
