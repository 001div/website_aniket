"use client";

import { useState, type FormEvent } from "react";
import { authApi, ApiError } from "@/admin/client";
import { useAuth } from "@/admin/Shell";

export default function AccountPage() {
  const { user, setUser } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const next = String(form.get("new_password"));
    setErrors({}); setNotice("");
    if (next !== form.get("confirm")) return setErrors({ confirm: "The two new passwords do not match." });
    setBusy(true);
    try {
      setUser(await authApi.changePassword(String(form.get("current_password")), next));
      formEl.reset();
      setNotice("Password changed. Other devices signed in to this account have been signed out.");
    } catch (err) { setErrors({ ...(err as ApiError).fields, _: (err as ApiError).status === 400 ? "" : (err as ApiError).message }); }
    setBusy(false);
  }

  return (
    <>
      <div className="a-head"><div><h1>Your account</h1><p>{user.full_name}, {user.email}</p></div></div>
      {user.must_change_password && <p className="a-notice" role="status">You are using a temporary password. Choose your own password to continue.</p>}
      {notice && <p className="a-notice" role="status">{notice}</p>}
      <form className="a-form a-form-narrow" onSubmit={submit}>
        <h2>Change password</h2>
        <div className="a-field"><label htmlFor="current">Current password</label><input id="current" name="current_password" type="password" autoComplete="current-password" required />{errors.current_password && <p className="a-error">{errors.current_password}</p>}</div>
        <div className="a-field"><label htmlFor="new">New password</label><input id="new" name="new_password" type="password" autoComplete="new-password" minLength={12} required /><p className="a-help">At least 12 characters. A sentence of several words is strong and easy to remember.</p>{errors.new_password && <p className="a-error">{errors.new_password}</p>}</div>
        <div className="a-field"><label htmlFor="confirm">New password again</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" required />{errors.confirm && <p className="a-error">{errors.confirm}</p>}</div>
        {errors._ && <p className="a-error" role="alert">{errors._}</p>}
        <div className="a-actions"><button type="submit" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Saving" : "Change password"}</button></div>
      </form>
      <section className="a-panel a-form-narrow">
        <h2>Two-step verification</h2>
        <p>Two-step verification is on for this account and cannot be turned off. If you change phones, ask a Super Admin to reset it from Administrators, then sign in again to enrol the new phone.</p>
      </section>
    </>
  );
}
