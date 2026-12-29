import logging

from django.conf import settings
from django.core.mail import send_mail

from content.models import SiteSettings

logger = logging.getLogger(__name__)


def notify_new_enquiry(enquiry):
    """Emails the owner. A mail failure must never lose the enquiry itself."""
    site = SiteSettings.load()
    recipients = [e.strip() for e in site.notification_emails.split(",") if e.strip()]
    if not recipients:
        return
    body = (
        f"A new enquiry was submitted on {site.site_name_en}.\n\n"
        f"From: {enquiry.name}\n"
        f"Email: {enquiry.email or '-'}\n"
        f"Phone: {enquiry.phone or '-'}\n"
        f"Subject: {enquiry.subject}\n\n"
        f"{enquiry.message}\n\n"
        f"Reply and track it here: {settings.PUBLIC_SITE_URL}/admin/enquiries\n"
    )
    try:
        # Header-injection safe: Django rejects newlines in subject.
        send_mail(f"New enquiry: {enquiry.subject}"[:150].replace("\n", " "), body, None, recipients)
    except Exception:  # noqa: BLE001 - logged, never raised to the visitor
        logger.exception("Could not send enquiry notification for #%s", enquiry.pk)
