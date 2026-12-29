# Profile & Organization Website

A bilingual (English / Hindi) public website with a separate admin panel, for an
organization, trust or public figure.

- `frontend/` — Next.js 16, React 19, TypeScript. Public site under `/en` and `/hi`, admin panel under `/admin`.
- `backend/` — Django 5.2 + Django REST Framework. PostgreSQL in production.
- `firebase.json` — Firebase Hosting in front of two Cloud Run services (website and API).
- `docs/DEPLOYMENT.md` — step-by-step production deployment on Google Cloud.
- `docs/SECURITY.md` — what is protected, how, and what the site owner must still do.

## Run it locally

You need Python 3.12+ and Node 22+. (Or run `docker compose up --build`, which also starts PostgreSQL.)

```bash
# 1. API (uses a local SQLite file when DATABASE_URL is not set and DJANGO_DEBUG=1)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DJANGO_DEBUG=1
python manage.py migrate
ADMIN_EMAIL=you@example.org ADMIN_PASSWORD='a-long-passphrase-here' python manage.py bootstrap
python manage.py seed_demo        # optional: fictional sample content to review the design
python manage.py runserver 8000

# 2. Website, in a second terminal
cd frontend
npm install
npm run dev                        # http://localhost:3000
```

Open `http://localhost:3000/admin`, sign in with the email and password from
step 1, scan the QR code with an authenticator app, save the recovery codes,
and choose your own password. Then replace the sample content.

Run the checks:

```bash
cd backend && DJANGO_DEBUG=1 python manage.py test     # 20 API and security tests
cd frontend && npm run typecheck && npm run build
```

## What the admin panel manages

| Section | What it controls |
| --- | --- |
| Posts, Categories | News & Updates, the homepage diary, Archives |
| Announcements | The bar at the top of every page |
| Media library | Every uploaded image, video and document |
| Photo albums | Photo Gallery (albums, captions, order) |
| Videos | Video Gallery (YouTube links or uploaded clips) |
| Documents | Downloads listed in Archives |
| Homepage banners | The rotating banner on the homepage |
| Profile | Homepage introduction, About page, key figures |
| Achievements | Achievements page and homepage list |
| Enquiries | Contact-form messages, status and internal notes |
| Website settings | Name, logo, phone, WhatsApp, email, address, social links, alert recipients |
| Administrators | Accounts and roles (Super Admins only) |
| Activity log | Every sign-in and change (Super Admins only) |

Every visitor-facing text has an English and a Hindi field. If the Hindi field
is empty the English text is shown on the Hindi site, and the other way round.
Published changes appear on the public site within about 30 seconds.

### Roles

| Role | Can do |
| --- | --- |
| Super Admin (2 at most) | Everything, including settings, administrators and the activity log |
| Content Manager | All content: create, edit, publish, delete; banners; profile |
| Editor | Create, edit and publish content; cannot delete, or change banners or the profile |
| Enquiry Manager | Enquiries only |

The table lives in `backend/accounts/permissions.py` and is enforced by the API, not by the screens.

## Adding features later

Each feature is a Django app plus pages; nothing existing needs to change.

1. `python manage.py startapp events`, add models, add it to `INSTALLED_APPS`.
2. Public endpoints: follow `content/views_public.py`. Admin endpoints: subclass
   `AdminViewSet` from `content/views_admin.py` (role checks and the audit trail
   come with it) and add a resource name to `accounts/permissions.py`.
3. Admin screen: one file under `frontend/src/app/admin/` using
   `ResourceManager` with a list of columns and fields (see `achievements/page.tsx`, 25 lines).
4. Public page: a folder under `frontend/src/app/[locale]/`, plus strings in `src/lib/i18n.ts`.

Events, memberships, donations, newsletters, notifications and analytics are
intentionally not included in this version.

## Known limits

- Uploaded videos are capped at 28 MB, because Cloud Run accepts request bodies
  up to 32 MB. Use YouTube for longer videos.
- Rate limits are counted per server instance. For strict global limits add a
  shared cache (Memorystore) or Cloud Armor; see `docs/SECURITY.md`.
- The admin panel is in English; the content it manages is bilingual.
