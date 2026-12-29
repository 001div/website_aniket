# Security

## What is implemented

| Area | How | Where |
| --- | --- | --- |
| Sign-in | Email + password (Argon2 hashes, 12-character minimum, common-password check), then a mandatory TOTP code. The password step alone never creates a session. | `accounts/views.py` |
| MFA | Enrolment is forced at first sign-in. Secrets are encrypted at rest (Fernet). A used code cannot be replayed. Eight one-time recovery codes, stored hashed. A Super Admin can reset a lost device. | `accounts/mfa.py` |
| Brute force | Account locks for 15 minutes after 5 failures (password or code); sign-in and MFA endpoints are rate limited; errors do not reveal whether an email exists. | `accounts/views.py`, `config/settings.py` |
| Sessions | 10-minute access token kept only in browser memory. 12-hour refresh token in an httpOnly, Secure, SameSite=Strict cookie, rotated on every use with reuse detection. Changing a password, role or MFA signs out every device. | `accounts/authentication.py`, `frontend/src/admin/client.ts` |
| CSRF | The only cookie-authenticated endpoints (refresh, sign-out) require SameSite=Strict, a custom header and a matching Origin. Everything else uses a bearer token. | `accounts/views.py` |
| Permissions | Four roles, checked by the API on every request. At most two Super Admins; the last one cannot be removed or demoted. | `accounts/permissions.py` |
| Input validation | All input goes through DRF serializers. Links are restricted to site-relative or `https://` (no `javascript:`). Post text is Markdown rendered without raw HTML. The ORM is used throughout (no string-built SQL). | `content/serializers_admin.py`, `frontend/src/components/ui.tsx` |
| Uploads | Allow-list of types, size limits, type detected from file bytes, images re-encoded (removes EXIF/GPS and embedded payloads), SVG and HTML rejected, random stored names, decompression-bomb guard. | `content/uploads.py` |
| Browser hardening | Per-request nonce Content-Security-Policy (no inline or third-party scripts), HSTS, no framing, nosniff, strict referrer policy, restrictive Permissions-Policy. Admin pages are `noindex` and never cached. | `frontend/src/proxy.ts`, `frontend/next.config.ts` |
| Enquiries | Validated, rate limited (5 per hour per address), honeypot for bots, readable only by Super Admins and Enquiry Managers. Email alert failures never lose the message. | `content/views_public.py`, `enquiries/` |
| Audit | Append-only log of sign-ins, failures and every create / edit / publish / delete / upload, with user and IP. | `audit/` |
| Secrets | None in the repository. Production refuses to start without `DJANGO_SECRET_KEY` and `DATABASE_URL`. | `config/settings.py` |
| Attack surface | Django's built-in `/admin` site and session authentication are not installed. | `config/settings.py` |

The automated tests in `backend/content/tests.py` cover the sign-in flow,
replay and lockout, token rotation, role boundaries, the Super Admin limit,
draft privacy, unsafe links, disguised uploads and enquiry rate limiting.

## What the owner must do

These depend on your Google Cloud project and cannot be done in code:

1. Keep secrets only in Secret Manager; restrict who can read them.
2. Follow `docs/DEPLOYMENT.md` for database backups and the encrypted off-site copy, and test a restore.
3. Give each administrator their own account. Do not share Super Admin logins.
4. Review the Activity log and remove accounts of people who have left.
5. Keep dependencies updated (`pip list --outdated`, `npm outdated`, `npm audit`) and redeploy.
6. Consider Cloud Armor (or reCAPTCHA on the contact form) if the site attracts abuse; the built-in rate limits are per server instance.
7. Before launch, have someone independent run a security review against the live deployment. The tests here verify the application logic, not your cloud configuration.
