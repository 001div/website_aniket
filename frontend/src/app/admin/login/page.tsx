"use client";

import QRCode from "qrcode";
import { useState, type FormEvent } from "react";
import { authApi, ApiError, type AdminUser } from "@/admin/client";
import { useSetUser } from "@/admin/Shell";

type Step = "password" | "setup" | "code" | "recovery";

export default function LoginPage() {
  const setUser = useSetUser();
  const [step, setStep] = useState<Step>("password");
  const [ticket, setTicket] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [pending, setPending] = useState<AdminUser | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true); setError("");
    try { await task(); } catch (e) { setError(e instanceof ApiError ? e.message : "Something went wrong. Try again."); }
    setBusy(false);
  }
  const field = (e: FormEvent<HTMLFormElement>, name: string) => String(new FormData(e.currentTarget).get(name) ?? "");

  const submitPassword = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = field(e, "email"), password = field(e, "password");
    run(async () => {
      const res = await authApi.login(email, password);
      if (res.next === "done") return setUser(res.user);
      setTicket(res.ticket);
      if (res.next === "mfa") return setStep("code");
      const setup = await authApi.mfaSetup(res.ticket);
      setSecret(setup.secret);
      setQr(await QRCode.toDataURL(setup.otpauth_uri, { margin: 1, width: 220 }));
      setStep("setup");
    });
  };

  const submitCode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = field(e, "code");
    run(async () => {
      const res = await authApi.finish(step === "setup" ? "activate" : "verify", ticket, code);
      if (res.recovery_codes) { setCodes(res.recovery_codes); setPending(res.user); setStep("recovery"); } else setUser(res.user);
    });
  };

  const restart = () => { setStep("password"); setError(""); };

  return (
    <main className="a-login">
      <div className="a-login-card">
        <p className="a-login-brand">Website admin</p>

        {step === "password" && (
          <form onSubmit={submitPassword}>
            <h1>Sign in</h1>
            <div className="a-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="username" required autoFocus /></div>
            <div className="a-field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
            {error && <p className="a-error" role="alert">{error}</p>}
            <button type="submit" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Checking" : "Continue"}</button>
          </form>
        )}

        {step === "setup" && (
          <form onSubmit={submitCode}>
            <h1>Set up two-step verification</h1>
            <p>Every administrator signs in with a password and a code from their phone. Scan this with Google Authenticator, Microsoft Authenticator or a similar app.</p>
            {qr && <img src={qr} alt="QR code for your authenticator app" width={220} height={220} className="a-qr" />}
            <p className="a-help">Cannot scan? Enter this key in the app: <code>{secret}</code></p>
            <div className="a-field"><label htmlFor="code">6-digit code from the app</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus /></div>
            {error && <p className="a-error" role="alert">{error}</p>}
            <button type="submit" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Checking" : "Turn on and sign in"}</button>
            <button type="button" className="a-link" onClick={restart}>Start again</button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={submitCode}>
            <h1>Enter your code</h1>
            <p>Open your authenticator app and enter the 6-digit code. If you have lost your phone, enter one of your recovery codes instead.</p>
            <div className="a-field"><label htmlFor="code">Code</label><input id="code" name="code" autoComplete="one-time-code" required autoFocus /></div>
            {error && <p className="a-error" role="alert">{error}</p>}
            <button type="submit" className="a-btn a-btn-primary" disabled={busy}>{busy ? "Checking" : "Sign in"}</button>
            <button type="button" className="a-link" onClick={restart}>Start again</button>
          </form>
        )}

        {step === "recovery" && (
          <div>
            <h1>Save your recovery codes</h1>
            <p>Each code signs you in once if you lose your phone. They are shown only now. Write them down or store them in a password manager.</p>
            <ul className="a-codes">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
            <button type="button" className="a-btn a-btn-primary" onClick={() => setUser(pending)}>I have saved them. Continue</button>
          </div>
        )}
      </div>
    </main>
  );
}
