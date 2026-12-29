#!/usr/bin/env bash
# Encrypted off-site database backup, in addition to Cloud SQL's own automated backups.
# Dumps PostgreSQL, encrypts the dump with a public key (only the holder of the
# private key can restore it), and uploads it to a Cloud Storage bucket.
#
#   DATABASE_URL=postgres://... BACKUP_BUCKET=gs://my-backups \
#   BACKUP_RECIPIENT=age1... ./scripts/backup.sh
#
# Needs: pg_dump, age (https://age-encryption.org), gsutil. Run it daily from
# Cloud Scheduler + a Cloud Run job. Restore:
#   gsutil cat gs://.../site-DATE.sql.gz.age | age -d -i key.txt | gunzip | psql "$DATABASE_URL"
set -euo pipefail
: "${DATABASE_URL:?}" "${BACKUP_BUCKET:?}" "${BACKUP_RECIPIENT:?}"
name="site-$(date -u +%Y%m%dT%H%M%SZ).sql.gz.age"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 | age -r "$BACKUP_RECIPIENT" | gsutil -q cp - "$BACKUP_BUCKET/$name"
echo "Uploaded $BACKUP_BUCKET/$name"
