# Deploying to Google Cloud

These steps were written against the current gcloud and Firebase CLIs but have not been
run against your project. Expect to adjust names, regions and machine sizes.

Architecture:

```
visitor ── HTTPS ──> Firebase Hosting (your domain, CDN, TLS)
                        ├── /api/**  ──> Cloud Run "site-api"  (Django) ──> Cloud SQL (PostgreSQL)
                        │                                        └──> Cloud Storage (uploads)
                        └── everything else ──> Cloud Run "site-web" (Next.js) ──> site-api
```

Why Next.js runs on Cloud Run and not as static files on Firebase Hosting:
content is published from the admin panel many times a day, and search engines
need complete HTML for every page in both languages. Firebase Hosting alone
serves only static files, so it sits in front as the domain, TLS and CDN layer
and forwards requests to Cloud Run.

The commands below use region `asia-south1` (Mumbai) and these names; change
them consistently (the service names also appear in `firebase.json`).

```bash
export PROJECT=your-project-id REGION=asia-south1 DOMAIN=example.org
gcloud config set project $PROJECT
gcloud services enable run.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com \
  artifactregistry.googleapis.com cloudbuild.googleapis.com storage.googleapis.com
```

## 1. Database (Cloud SQL for PostgreSQL)

```bash
gcloud sql instances create site-db --database-version=POSTGRES_17 --region=$REGION \
  --tier=db-g1-small --backup-start-time=20:30 --enable-point-in-time-recovery \
  --retained-backups-count=14 --require-ssl
gcloud sql databases create site --instance=site-db
gcloud sql users create site --instance=site-db --password="$(openssl rand -base64 30)"   # note the password
```

Cloud SQL encrypts data and automated backups at rest. `scripts/backup.sh` adds
an independent, client-side encrypted copy in a separate bucket (step 7).

## 2. Media bucket

```bash
gsutil mb -l $REGION -b on gs://$PROJECT-media          # uniform bucket-level access
gsutil iam ch allUsers:objectViewer gs://$PROJECT-media # uploads are public website content
```

Only published website media goes in this bucket. Never store private files there.

## 3. Secrets

```bash
for s in django-secret jwt-key mfa-key; do
  python3 -c "import secrets;print(secrets.token_urlsafe(64),end='')" | gcloud secrets create $s --data-file=-
done
printf 'postgres://site:DB_PASSWORD@//cloudsql/%s:%s:site-db/site' $PROJECT $REGION | gcloud secrets create database-url --data-file=-
printf 'SMTP_PASSWORD' | gcloud secrets create email-password --data-file=-
```

Keep `mfa-key` safe: if it is lost, every administrator has to re-enrol their authenticator.

## 4. API service

```bash
gcloud iam service-accounts create site-api
SA=site-api@$PROJECT.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding $PROJECT --member=serviceAccount:$SA --role=roles/cloudsql.client
gcloud projects add-iam-policy-binding $PROJECT --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor
gsutil iam ch serviceAccount:$SA:objectAdmin gs://$PROJECT-media

gcloud run deploy site-api --source backend --region $REGION --service-account $SA \
  --allow-unauthenticated --add-cloudsql-instances $PROJECT:$REGION:site-db \
  --min-instances 0 --max-instances 4 --memory 512Mi \
  --set-env-vars "DJANGO_DEBUG=0,GCS_BUCKET_NAME=$PROJECT-media,SITE_ORIGINS=https://$DOMAIN,PUBLIC_SITE_URL=https://$DOMAIN,NUM_PROXIES=2,EMAIL_HOST=smtp.example.com,EMAIL_HOST_USER=apikey,DEFAULT_FROM_EMAIL=no-reply@$DOMAIN" \
  --set-secrets "DJANGO_SECRET_KEY=django-secret:latest,JWT_SIGNING_KEY=jwt-key:latest,MFA_ENCRYPTION_KEY=mfa-key:latest,DATABASE_URL=database-url:latest,EMAIL_HOST_PASSWORD=email-password:latest"

API_URL=$(gcloud run services describe site-api --region $REGION --format 'value(status.url)')
# "^@^" switches the list separator so the value itself can contain a comma
gcloud run services update site-api --region $REGION \
  --update-env-vars "^@^DJANGO_ALLOWED_HOSTS=$DOMAIN,${API_URL#https://}"
```

Create the tables and the first Super Admin with a one-off job:

```bash
gcloud run jobs deploy site-migrate --source backend --region $REGION --service-account $SA \
  --set-cloudsql-instances $PROJECT:$REGION:site-db \
  --set-env-vars "DJANGO_DEBUG=0,DJANGO_ALLOWED_HOSTS=x,ADMIN_EMAIL=owner@$DOMAIN,ADMIN_NAME=Owner" \
  --set-secrets "DJANGO_SECRET_KEY=django-secret:latest,DATABASE_URL=database-url:latest,ADMIN_PASSWORD=admin-initial-password:latest" \
  --command sh --args "-c,python manage.py migrate && python manage.py bootstrap"
gcloud run jobs execute site-migrate --region $REGION --wait
```

(`admin-initial-password` is a secret you create first; it is a temporary
password of at least 12 characters and must be changed at first sign-in. Delete
the secret afterwards.) Re-run this job after every backend release to apply migrations.

## 5. Website service

```bash
gcloud artifacts repositories create site --repository-format=docker --location=$REGION
gcloud auth configure-docker $REGION-docker.pkg.dev
IMAGE=$REGION-docker.pkg.dev/$PROJECT/site/site-web
docker build frontend -t $IMAGE --build-arg NEXT_PUBLIC_SITE_URL=https://$DOMAIN --build-arg API_INTERNAL_URL=$API_URL
docker push $IMAGE
gcloud run deploy site-web --image $IMAGE --region $REGION --allow-unauthenticated \
  --min-instances 0 --max-instances 4 --memory 512Mi \
  --set-env-vars "API_INTERNAL_URL=$API_URL,NEXT_PUBLIC_SITE_URL=https://$DOMAIN,MEDIA_ORIGIN=https://storage.googleapis.com"
```

## 6. Firebase Hosting and the domain

```bash
npm install -g firebase-tools
cp .firebaserc.example .firebaserc      # put your project id in it
firebase deploy --only hosting
```

Then in the Firebase console: Hosting → Add custom domain → follow the DNS
steps. Firebase issues and renews the TLS certificate. HTTP is redirected to
HTTPS automatically and the app sends HSTS.

Two details that the code already handles, worth knowing when debugging:

- Firebase Hosting forwards only a cookie named `__session` to Cloud Run. The
  admin session cookie uses exactly that name.
- Requests through Hosting time out after 60 seconds and are limited to 32 MB.

## 7. Encrypted off-site backups

Create an `age` key pair on an offline machine (`age-keygen -o backup-key.txt`),
keep the private key off Google Cloud, and schedule `scripts/backup.sh` daily
(Cloud Scheduler → Cloud Run job) with the public key in `BACKUP_RECIPIENT` and
a separate bucket with a retention policy in `BACKUP_BUCKET`. Test a restore
before you rely on it. Also turn on Object Versioning for the media bucket:
`gsutil versioning set on gs://$PROJECT-media`.

## 8. After the first deploy

1. Sign in at `https://$DOMAIN/admin`, enrol two-step verification, save the
   recovery codes, change the temporary password.
2. Create the second Super Admin and the other accounts in Administrators.
3. Fill in Website settings (including the alert email addresses) and Profile.
4. Send a test message from the Contact page and confirm the alert email arrives.
5. Submit `https://$DOMAIN/sitemap.xml` in Google Search Console.
