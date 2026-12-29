"""
Every visitor-facing text field exists twice: `<name>_en` and `<name>_hi`.
The public API returns one language per request and falls back to the other
when a translation has not been written yet.
"""
import uuid

from django.conf import settings
from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone
from django.utils.text import slugify


def unique_slug(instance, source):
    base = slugify(source)[:70] or uuid.uuid4().hex[:8]
    slug, n = base, 2
    qs = type(instance).objects.exclude(pk=instance.pk)
    while qs.filter(slug=slug).exists():
        slug, n = f"{base}-{n}", n + 1
    return slug


class Timestamped(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class MediaAsset(Timestamped):
    class Kind(models.TextChoices):
        IMAGE = "image", "Image"
        VIDEO = "video", "Video"
        DOCUMENT = "document", "Document"

    kind = models.CharField(max_length=10, choices=Kind.choices, db_index=True)
    file = models.FileField(upload_to="uploads", max_length=255)
    thumb = models.FileField(upload_to="uploads", max_length=255, blank=True)
    original_name = models.CharField(max_length=255)
    size = models.PositiveBigIntegerField(default=0)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    alt_en = models.CharField(max_length=200, blank=True)
    alt_hi = models.CharField(max_length=200, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_name


@receiver(post_delete, sender=MediaAsset)
def _remove_files(sender, instance, **kwargs):
    for f in (instance.file, instance.thumb):
        if f:
            f.delete(save=False)


def image_fk(related_name="+", on_delete=models.SET_NULL):
    return models.ForeignKey(
        MediaAsset, null=on_delete is models.SET_NULL, blank=on_delete is models.SET_NULL,
        on_delete=on_delete, related_name=related_name,
    )


class Singleton(Timestamped):
    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.get_or_create(pk=1)[0]


class SiteSettings(Singleton):
    site_name_en = models.CharField(max_length=120, default="Website")
    site_name_hi = models.CharField(max_length=120, blank=True)
    tagline_en = models.CharField(max_length=200, blank=True)
    tagline_hi = models.CharField(max_length=200, blank=True)
    meta_description_en = models.CharField(max_length=300, blank=True)
    meta_description_hi = models.CharField(max_length=300, blank=True)
    logo = image_fk()
    phone = models.CharField(max_length=30, blank=True)
    whatsapp = models.CharField(max_length=20, blank=True, help_text="Digits with country code, e.g. 919800000000")
    email = models.EmailField(blank=True)
    address_en = models.TextField(blank=True)
    address_hi = models.TextField(blank=True)
    office_hours_en = models.CharField(max_length=200, blank=True)
    office_hours_hi = models.CharField(max_length=200, blank=True)
    facebook_url = models.URLField(blank=True)
    x_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    youtube_url = models.URLField(blank=True)
    notification_emails = models.CharField(
        max_length=500, blank=True, help_text="Comma-separated addresses that receive new enquiry alerts"
    )

    def __str__(self):
        return "Website settings"


class Profile(Singleton):
    name_en = models.CharField(max_length=120, default="Name")
    name_hi = models.CharField(max_length=120, blank=True)
    designation_en = models.CharField(max_length=200, blank=True)
    designation_hi = models.CharField(max_length=200, blank=True)
    intro_en = models.TextField(blank=True, help_text="Two or three sentences shown on the homepage")
    intro_hi = models.TextField(blank=True)
    biography_en = models.TextField(blank=True)
    biography_hi = models.TextField(blank=True)
    mission_en = models.TextField(blank=True)
    mission_hi = models.TextField(blank=True)
    vision_en = models.TextField(blank=True)
    vision_hi = models.TextField(blank=True)
    portrait = image_fk()
    # [{"value": "1,200", "label_en": "...", "label_hi": "..."}]
    highlights = models.JSONField(default=list, blank=True)

    def __str__(self):
        return "Profile"


class Banner(Timestamped):
    title_en = models.CharField(max_length=160)
    title_hi = models.CharField(max_length=160, blank=True)
    subtitle_en = models.CharField(max_length=300, blank=True)
    subtitle_hi = models.CharField(max_length=300, blank=True)
    image = image_fk(on_delete=models.CASCADE)
    link_url = models.CharField(max_length=300, blank=True)
    link_label_en = models.CharField(max_length=60, blank=True)
    link_label_hi = models.CharField(max_length=60, blank=True)
    order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "-created_at"]

    def __str__(self):
        return self.title_en


class Announcement(Timestamped):
    text_en = models.CharField(max_length=300)
    text_hi = models.CharField(max_length=300, blank=True)
    link_url = models.CharField(max_length=300, blank=True)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-starts_at"]

    def __str__(self):
        return self.text_en[:80]

    @classmethod
    def current(cls):
        now = timezone.now()
        return cls.objects.filter(is_active=True, starts_at__lte=now).filter(
            models.Q(ends_at__isnull=True) | models.Q(ends_at__gte=now)
        )


class Category(models.Model):
    name_en = models.CharField(max_length=80)
    name_hi = models.CharField(max_length=80, blank=True)
    slug = models.SlugField(max_length=80, unique=True, blank=True)

    class Meta:
        ordering = ["name_en"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name_en

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name_en)
        super().save(*args, **kwargs)


class Post(Timestamped):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    title_en = models.CharField(max_length=200)
    title_hi = models.CharField(max_length=200, blank=True)
    slug = models.SlugField(max_length=80, unique=True, blank=True)
    summary_en = models.TextField(max_length=400, blank=True)
    summary_hi = models.TextField(max_length=400, blank=True)
    body_en = models.TextField(blank=True)  # Markdown
    body_hi = models.TextField(blank=True)
    cover = image_fk()
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="posts")
    location_en = models.CharField(max_length=120, blank=True)
    location_hi = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)
    is_featured = models.BooleanField(default=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")

    class Meta:
        ordering = ["-published_at", "-created_at"]

    def __str__(self):
        return self.title_en

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title_en)
        if self.status == self.Status.PUBLISHED and not self.published_at:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)

    @classmethod
    def live(cls):
        return cls.objects.filter(status=cls.Status.PUBLISHED, published_at__lte=timezone.now())


class Album(Timestamped):
    title_en = models.CharField(max_length=200)
    title_hi = models.CharField(max_length=200, blank=True)
    slug = models.SlugField(max_length=80, unique=True, blank=True)
    description_en = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)
    cover = image_fk()
    event_date = models.DateField(default=timezone.localdate, db_index=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-event_date", "-created_at"]

    def __str__(self):
        return self.title_en

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.title_en)
        super().save(*args, **kwargs)


class Photo(Timestamped):
    album = models.ForeignKey(Album, on_delete=models.CASCADE, related_name="photos")
    image = image_fk(on_delete=models.CASCADE)
    caption_en = models.CharField(max_length=300, blank=True)
    caption_hi = models.CharField(max_length=300, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self):
        return self.caption_en or f"Photo {self.pk}"


class Video(Timestamped):
    class Source(models.TextChoices):
        YOUTUBE = "youtube", "YouTube"
        UPLOAD = "upload", "Uploaded file"

    title_en = models.CharField(max_length=200)
    title_hi = models.CharField(max_length=200, blank=True)
    description_en = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)
    source = models.CharField(max_length=10, choices=Source.choices, default=Source.YOUTUBE)
    youtube_id = models.CharField(max_length=20, blank=True)
    file = image_fk()
    poster = image_fk()
    published_at = models.DateTimeField(default=timezone.now, db_index=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-published_at"]

    def __str__(self):
        return self.title_en


class Document(Timestamped):
    title_en = models.CharField(max_length=200)
    title_hi = models.CharField(max_length=200, blank=True)
    description_en = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)
    file = image_fk(on_delete=models.CASCADE)
    published_at = models.DateTimeField(default=timezone.now, db_index=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-published_at"]

    def __str__(self):
        return self.title_en


class Achievement(Timestamped):
    title_en = models.CharField(max_length=200)
    title_hi = models.CharField(max_length=200, blank=True)
    description_en = models.TextField(blank=True)
    description_hi = models.TextField(blank=True)
    issuer_en = models.CharField(max_length=200, blank=True)
    issuer_hi = models.CharField(max_length=200, blank=True)
    date = models.DateField(db_index=True)
    image = image_fk()
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-date"]

    def __str__(self):
        return self.title_en
