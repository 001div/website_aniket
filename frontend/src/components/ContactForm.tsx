"use client";

import { useState, type FormEvent } from "react";
import type { Dict, Locale } from "@/lib/i18n";

type Errors = Record<string, string>;

export function ContactForm({ t, locale }: { t: Dict["contact"]; locale: Locale }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<Errors>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setState("sending");
    setErrors({});
    try {
      const res = await fetch("/api/v1/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, language: locale }),
      });
      if (res.ok) {
        form.reset();
        setState("sent");
        return;
      }
      if (res.status === 429) setErrors({ form: t.tooMany });
      else if (res.status === 400) {
        const body = (await res.json()) as Record<string, string[] | string>;
        const next: Errors = {};
        for (const [k, v] of Object.entries(body)) next[k] = Array.isArray(v) ? v[0] : String(v);
        if (next.email && !data.email && !data.phone) next.email = t.contactHint;
        setErrors(next);
      } else setErrors({ form: t.failed });
    } catch {
      setErrors({ form: t.failed });
    }
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div className="form-done" role="status">
        <h2>{t.sent}</h2>
        <p>{t.sentBody}</p>
        <button type="button" className="button button-quiet" onClick={() => setState("idle")}>{t.another}</button>
      </div>
    );
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={`c-${name}`}>{label}</label>
      <input id={`c-${name}`} name={name} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `e-${name}` : undefined} {...props} />
      {errors[name] && <p className="field-error" id={`e-${name}`}>{errors[name]}</p>}
    </div>
  );

  return (
    <form className="form" onSubmit={submit} noValidate={false}>
      {field("name", t.name, { required: true, minLength: 2, maxLength: 120, autoComplete: "name" })}
      <div className="field-pair">
        {field("email", t.emailField, { type: "email", autoComplete: "email", maxLength: 254 })}
        {field("phone", t.phoneField, { type: "tel", autoComplete: "tel", maxLength: 20, inputMode: "tel" })}
      </div>
      <p className="field-hint">{t.contactHint}</p>
      {field("subject", t.subject, { required: true, maxLength: 200 })}
      <div className="field">
        <label htmlFor="c-message">{t.message}</label>
        <textarea id="c-message" name="message" rows={6} required minLength={10} maxLength={5000} aria-invalid={!!errors.message} />
        {errors.message && <p className="field-error">{errors.message}</p>}
      </div>
      {/* Hidden from people; bots that fill it are discarded by the server. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {errors.form && <p className="form-error" role="alert">{errors.form}</p>}
      <button type="submit" className="button" disabled={state === "sending"}>
        {state === "sending" ? t.sending : t.send}
      </button>
      <p className="field-hint">{t.privacy}</p>
    </form>
  );
}
