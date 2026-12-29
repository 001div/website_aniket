import os

from django.core.management.base import BaseCommand, CommandError

from accounts.models import Role, User
from content.models import Profile, SiteSettings


class Command(BaseCommand):
    help = (
        "Prepares a fresh database: creates the settings and profile records and "
        "the first Super Admin. Reads ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME "
        "from the environment. Safe to run repeatedly."
    )

    def handle(self, *args, **options):
        SiteSettings.load()
        Profile.load()
        if User.objects.filter(role=Role.SUPER_ADMIN).exists():
            self.stdout.write("A Super Admin already exists; nothing to create.")
            return
        email, password = os.environ.get("ADMIN_EMAIL"), os.environ.get("ADMIN_PASSWORD")
        if not email or not password:
            raise CommandError("Set ADMIN_EMAIL and ADMIN_PASSWORD to create the first Super Admin.")
        if len(password) < 12:
            raise CommandError("ADMIN_PASSWORD must be at least 12 characters.")
        User.objects.create_superuser(
            email, password, full_name=os.environ.get("ADMIN_NAME", "Super Admin"), must_change_password=True
        )
        self.stdout.write(self.style.SUCCESS(
            f"Created Super Admin {email}. They will set up two-step verification at first sign-in."
        ))
