import io
import time

import pyotp
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from accounts import mfa
from accounts.models import Role, User
from audit.models import AuditLog
from content.models import MediaAsset, Post, SiteSettings
from enquiries.models import Enquiry

PASSWORD = "correct-horse-battery-staple"
AJAX = {"HTTP_X_REQUESTED_WITH": "XMLHttpRequest"}


def png(size=(40, 30)):
    buf = io.BytesIO()
    Image.new("RGB", size, "#1B2A5B").save(buf, "PNG")
    return buf.getvalue()


@override_settings(MEDIA_ROOT="/tmp/site-test-media", EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class Base(APITestCase):
    def setUp(self):
        cache.clear()

    def make_user(self, role=Role.SUPER_ADMIN, email=None):
        return User.objects.create_user(email or f"{role}@example.org", PASSWORD, full_name=role, role=role)

    def sign_in(self, user):
        """Full password + MFA flow; leaves the client authenticated."""
        r = self.client.post("/api/v1/auth/login", {"email": user.email, "password": PASSWORD})
        self.assertEqual(r.status_code, 200, r.data)
        if r.data["next"] == "mfa_setup":
            setup = self.client.post("/api/v1/auth/mfa/setup", {"ticket": r.data["ticket"]})
            code = pyotp.TOTP(setup.data["secret"]).now()
            r2 = self.client.post("/api/v1/auth/mfa/activate", {"ticket": r.data["ticket"], "code": code})
        else:
            user.refresh_from_db()
            user.mfa_last_step = 0
            user.save()
            r2 = self.client.post("/api/v1/auth/mfa/verify", {"ticket": r.data["ticket"], "code": pyotp.TOTP(mfa._secret(user)).now()})
        self.assertEqual(r2.status_code, 200, r2.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {r2.data['access']}")
        return r2


class AuthTests(Base):
    def test_password_alone_never_gives_a_session(self):
        user = self.make_user()
        r = self.client.post("/api/v1/auth/login", {"email": user.email, "password": PASSWORD})
        self.assertNotIn("access", r.data)
        self.assertEqual(r.data["next"], "mfa_setup")
        self.assertEqual(self.client.get("/api/v1/admin/me").status_code, 401)

    def test_enrol_then_sign_in_with_totp(self):
        user = self.make_user()
        first = self.sign_in(user)
        self.assertEqual(len(first.data["recovery_codes"]), 8)
        self.assertIn("__session", first.cookies)
        self.assertTrue(first.cookies["__session"]["httponly"])
        self.assertEqual(self.client.get("/api/v1/admin/me").data["role"], "super_admin")
        user.refresh_from_db()
        self.assertTrue(user.mfa_enabled)
        self.assertNotIn(pyotp.TOTP(mfa._secret(user)).secret, user.mfa_secret)  # stored encrypted

    def test_wrong_and_replayed_codes_are_rejected(self):
        user = self.make_user()
        self.sign_in(user)
        user.refresh_from_db()
        used_step = user.mfa_last_step
        code = pyotp.TOTP(mfa._secret(user)).at(used_step * 30)
        r = self.client.post("/api/v1/auth/login", {"email": user.email, "password": PASSWORD})
        replay = self.client.post("/api/v1/auth/mfa/verify", {"ticket": r.data["ticket"], "code": code})
        self.assertEqual(replay.status_code, 400)
        wrong = self.client.post("/api/v1/auth/mfa/verify", {"ticket": r.data["ticket"], "code": "000000"})
        self.assertEqual(wrong.status_code, 400)

    def test_recovery_code_works_once(self):
        user = self.make_user()
        codes = self.sign_in(user).data["recovery_codes"]
        for expected in (200, 400):
            r = self.client.post("/api/v1/auth/login", {"email": user.email, "password": PASSWORD})
            v = self.client.post("/api/v1/auth/mfa/verify", {"ticket": r.data["ticket"], "code": codes[0]})
            self.assertEqual(v.status_code, expected)

    def test_account_locks_after_repeated_failures(self):
        user = self.make_user()
        for _ in range(5):
            self.client.post("/api/v1/auth/login", {"email": user.email, "password": "wrong"})
        r = self.client.post("/api/v1/auth/login", {"email": user.email, "password": PASSWORD})
        self.assertEqual(r.status_code, 400)
        self.assertIn("Too many", r.data["detail"])

    def test_refresh_rotates_and_needs_ajax_header(self):
        self.sign_in(self.make_user())
        self.assertEqual(self.client.post("/api/v1/auth/refresh").status_code, 400)
        old = self.client.cookies["__session"].value
        ok = self.client.post("/api/v1/auth/refresh", **AJAX)
        self.assertEqual(ok.status_code, 200)
        self.client.cookies["__session"] = old  # reuse of a rotated token
        self.assertEqual(self.client.post("/api/v1/auth/refresh", **AJAX).status_code, 401)

    def test_password_change_revokes_old_tokens(self):
        user = self.make_user()
        old_access = self.sign_in(user).data["access"]
        r = self.client.post("/api/v1/auth/password", {"current_password": PASSWORD, "new_password": "a-brand-new-passphrase-42"})
        self.assertEqual(r.status_code, 200, r.data)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {old_access}")
        self.assertEqual(self.client.get("/api/v1/admin/me").status_code, 401)


class PermissionTests(Base):
    def test_anonymous_cannot_reach_admin_api(self):
        for path in ("me", "posts", "enquiries", "users", "settings", "audit", "media"):
            self.assertEqual(self.client.get(f"/api/v1/admin/{path}").status_code, 401, path)

    def test_role_boundaries(self):
        post = Post.objects.create(title_en="Hello")
        self.sign_in(self.make_user(Role.EDITOR))
        self.assertEqual(self.client.post("/api/v1/admin/posts", {"title_en": "By editor", "status": "published"}).status_code, 201)
        self.assertEqual(self.client.delete(f"/api/v1/admin/posts/{post.pk}").status_code, 403)
        for path in ("enquiries", "users", "audit", "settings"):
            self.assertEqual(self.client.get(f"/api/v1/admin/{path}").status_code, 403, path)

        self.sign_in(self.make_user(Role.ENQUIRY_MANAGER))
        self.assertEqual(self.client.get("/api/v1/admin/enquiries").status_code, 200)
        self.assertEqual(self.client.get("/api/v1/admin/posts").status_code, 403)

        self.sign_in(self.make_user(Role.CONTENT_MANAGER))
        self.assertEqual(self.client.delete(f"/api/v1/admin/posts/{post.pk}").status_code, 204)
        self.assertEqual(self.client.patch("/api/v1/admin/settings", {"phone": "1"}).status_code, 403)

    def test_super_admin_limit_and_last_admin_protection(self):
        first = self.make_user()
        self.sign_in(first)
        new = {"full_name": "X", "role": "super_admin", "password": "another-long-passphrase-9"}
        self.assertEqual(self.client.post("/api/v1/admin/users", {**new, "email": "two@example.org"}).status_code, 201)
        self.assertEqual(self.client.post("/api/v1/admin/users", {**new, "email": "three@example.org"}).status_code, 400)
        User.objects.filter(email="two@example.org").delete()
        r = self.client.patch(f"/api/v1/admin/users/{first.pk}", {"role": "editor"})
        self.assertEqual(r.status_code, 400)

    def test_changes_are_audited(self):
        self.sign_in(self.make_user())
        self.client.post("/api/v1/admin/posts", {"title_en": "Audited", "status": "published"})
        self.assertTrue(AuditLog.objects.filter(action="publish", summary="Audited").exists())
        self.assertTrue(AuditLog.objects.filter(action="login").exists())


class ContentTests(Base):
    def test_drafts_and_scheduled_posts_stay_private(self):
        Post.objects.create(title_en="Draft")
        Post.objects.create(title_en="Live", title_hi="प्रकाशित", status="published")
        r = self.client.get("/api/v1/public/posts?lang=hi")
        self.assertEqual([p["title"] for p in r.data["results"]], ["प्रकाशित"])
        self.assertEqual(self.client.get("/api/v1/public/posts/draft").status_code, 404)

    def test_hindi_falls_back_to_english(self):
        Post.objects.create(title_en="Only English", status="published")
        r = self.client.get("/api/v1/public/posts?lang=hi")
        self.assertEqual(r.data["results"][0]["title"], "Only English")

    def test_unsafe_links_are_rejected(self):
        self.sign_in(self.make_user())
        for bad in ("javascript:alert(1)", "http://insecure.example", "//evil.example"):
            r = self.client.post("/api/v1/admin/announcements", {"text_en": "x", "link_url": bad})
            self.assertEqual(r.status_code, 400, bad)

    def test_image_upload_is_reencoded(self):
        self.sign_in(self.make_user())
        r = self.client.post("/api/v1/admin/media", {"file": SimpleUploadedFile("a.png", png())}, format="multipart")
        self.assertEqual(r.status_code, 201, r.data)
        self.assertTrue(r.data["url"].endswith(".webp"))
        self.assertNotIn("a.png", r.data["url"])

    def test_disguised_and_disallowed_uploads_are_rejected(self):
        self.sign_in(self.make_user())
        cases = [
            SimpleUploadedFile("photo.jpg", b"<?php echo 1; ?>"),
            SimpleUploadedFile("page.html", b"<script>alert(1)</script>"),
            SimpleUploadedFile("drawing.svg", b"<svg onload='alert(1)'/>"),
            SimpleUploadedFile("report.pdf", b"MZ\x90\x00 not a pdf"),
        ]
        for f in cases:
            r = self.client.post("/api/v1/admin/media", {"file": f}, format="multipart")
            self.assertEqual(r.status_code, 400, f.name)
        self.assertEqual(MediaAsset.objects.count(), 0)


class EnquiryTests(Base):
    payload = {"name": "Ravi Kumar", "email": "ravi@example.com", "subject": "Pension", "message": "Please advise on the pension form."}

    def test_enquiry_is_stored_and_owner_notified(self):
        site = SiteSettings.load()
        site.notification_emails = "owner@example.org"
        site.save()
        r = self.client.post("/api/v1/public/enquiries", self.payload)
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual(Enquiry.objects.get().status, "new")
        self.assertEqual(mail.outbox[0].to, ["owner@example.org"])

    def test_honeypot_and_validation(self):
        self.client.post("/api/v1/public/enquiries", {**self.payload, "website": "http://spam"})
        self.assertEqual(Enquiry.objects.count(), 0)
        r = self.client.post("/api/v1/public/enquiries", {"name": "A", "subject": "", "message": "short"})
        self.assertEqual(r.status_code, 400)

    def test_enquiries_are_rate_limited(self):
        codes = [self.client.post("/api/v1/public/enquiries", self.payload).status_code for _ in range(7)]
        self.assertIn(429, codes)

    def test_visitors_cannot_read_enquiries(self):
        Enquiry.objects.create(name="A", subject="B", message="C" * 20)
        self.assertEqual(self.client.get("/api/v1/public/enquiries").status_code, 405)
        self.assertEqual(self.client.get("/api/v1/admin/enquiries").status_code, 401)
