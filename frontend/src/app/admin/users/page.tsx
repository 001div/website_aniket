"use client";

import { useState } from "react";
import { api, ApiError, when, type Row } from "@/admin/client";
import { ResourceManager } from "@/admin/ResourceManager";

const ROLES = [
  { value: "super_admin", label: "Super Admin: everything, including settings and administrators (2 at most)" },
  { value: "content_manager", label: "Content Manager: all content, banners and profile" },
  { value: "editor", label: "Editor: create, edit and publish content; cannot delete" },
  { value: "enquiry_manager", label: "Enquiry Manager: visitor enquiries only" },
];
const roleName = (v: unknown) => ROLES.find((r) => r.value === v)?.label.split(":")[0] ?? String(v);

function ResetMfa({ row, reload }: { row: Row; reload: () => void }) {
  const [message, setMessage] = useState("");
  async function reset() {
    try {
      await api.post(`admin/users/${row.id}/reset-mfa`);
      setMessage("Two-step verification was reset. They will set it up again at their next sign-in, and are signed out everywhere.");
      reload();
    } catch (e) { setMessage((e as ApiError).message); }
  }
  return (
    <section className="a-panel">
      <h2>Two-step verification</h2>
      <p>If {String(row.full_name)} has lost their phone, reset two-step verification so they can enrol a new authenticator app.</p>
      <button type="button" className="a-btn" onClick={reset}>Reset two-step verification</button>
      {message && <p className="a-notice" role="status">{message}</p>}
    </section>
  );
}

export default function UsersPage() {
  return (
    <ResourceManager
      resource="users" title="Administrators" noun="administrator"
      intro="People who can sign in to this panel. Every account must use two-step verification."
      rowLabel={(r) => String(r.full_name)}
      columns={[
        { key: "full_name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "role", label: "Role", render: (r) => roleName(r.role) },
        { key: "is_active", label: "Can sign in", render: (r) => (r.is_active ? "Yes" : "No") },
        { key: "mfa_enabled", label: "Two-step set up", render: (r) => (r.mfa_enabled ? "Yes" : "Not yet") },
        { key: "last_login", label: "Last sign-in", render: (r) => when(r.last_login as string) || "Never" },
      ]}
      fields={[
        { name: "full_name", label: "Full name", required: true, maxLength: 120 },
        { name: "email", label: "Email address", type: "email", required: true },
        { name: "role", label: "Role", type: "select", options: ROLES, required: true, initial: "editor" },
        { name: "password", label: "Temporary password", type: "password", help: "At least 12 characters. Required for a new account; fill it on an existing account only to reset the password. The person must change it at first sign-in." },
        { name: "is_active", label: "Allow this person to sign in", type: "bool", initial: true },
      ]}
      extra={(row, reload) => <ResetMfa row={row} reload={reload} />}
    />
  );
}
