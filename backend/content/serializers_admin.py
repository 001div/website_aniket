import re

from rest_framework import serializers

from audit.models import AuditLog
from enquiries.models import Enquiry

from .models import (
    Achievement, Album, Announcement, Banner, Category, Document, MediaAsset, Photo, Post, Profile, SiteSettings, Video,
)

SAFE_LINK = re.compile(r"^(/(?!/)|https://)[^\s<>\"']*$")
YOUTUBE_ID = re.compile(r"(?:v=|youtu\.be/|embed/|shorts/|live/)([A-Za-z0-9_-]{11})")


class MediaAssetSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    thumb_url = serializers.SerializerMethodField()

    class Meta:
        model = MediaAsset
        fields = ["id", "kind", "url", "thumb_url", "original_name", "size", "width", "height", "alt_en", "alt_hi", "created_at"]
        read_only_fields = ["kind", "original_name", "size", "width", "height", "created_at"]

    def get_url(self, obj):
        return obj.file.url

    def get_thumb_url(self, obj):
        return obj.thumb.url if obj.thumb else None


class AdminSerializer(serializers.ModelSerializer):
    """
    Base for content serializers. `media_kinds` maps each media foreign key to
    the asset kind it must point at; the response adds `<field>_detail`.
    `link_fields` are restricted to site-relative or https links.
    """

    media_kinds = {}
    link_fields = ()

    def to_representation(self, obj):
        data = super().to_representation(obj)
        for field in self.media_kinds:
            asset = getattr(obj, field)
            data[f"{field}_detail"] = MediaAssetSerializer(asset).data if asset else None
        return data

    def validate(self, attrs):
        errors = {}
        for field, kind in self.media_kinds.items():
            asset = attrs.get(field)
            if asset is not None and asset.kind != kind:
                errors[field] = f"Choose a file of type: {kind}."
        for field in self.link_fields:
            if attrs.get(field) and not SAFE_LINK.match(attrs[field]):
                errors[field] = "Links must start with / (a page on this site) or https://"
        if errors:
            raise serializers.ValidationError(errors)
        return attrs


class SiteSettingsSerializer(AdminSerializer):
    media_kinds = {"logo": "image"}

    class Meta:
        model = SiteSettings
        exclude = ["id", "created_at"]

    def validate_whatsapp(self, value):
        value = re.sub(r"[^0-9]", "", value)
        if value and not 8 <= len(value) <= 15:
            raise serializers.ValidationError("Enter the number with country code, digits only.")
        return value

    def validate_notification_emails(self, value):
        field = serializers.EmailField()
        return ", ".join(field.run_validation(v.strip()) for v in value.split(",") if v.strip())


class ProfileSerializer(AdminSerializer):
    media_kinds = {"portrait": "image"}

    class Meta:
        model = Profile
        exclude = ["id", "created_at"]

    def validate_highlights(self, value):
        if not isinstance(value, list) or len(value) > 6:
            raise serializers.ValidationError("Add at most 6 highlights.")
        clean = []
        for item in value:
            if not isinstance(item, dict) or not str(item.get("value", "")).strip():
                raise serializers.ValidationError("Each highlight needs a figure and a label.")
            clean.append({k: str(item.get(k, ""))[:80] for k in ("value", "label_en", "label_hi")})
        return clean


class BannerSerializer(AdminSerializer):
    media_kinds = {"image": "image"}
    link_fields = ("link_url",)

    class Meta:
        model = Banner
        fields = "__all__"


class AnnouncementSerializer(AdminSerializer):
    link_fields = ("link_url",)

    class Meta:
        model = Announcement
        fields = "__all__"


class CategorySerializer(AdminSerializer):
    class Meta:
        model = Category
        fields = "__all__"


class PostSerializer(AdminSerializer):
    media_kinds = {"cover": "image"}
    author_name = serializers.CharField(source="author.full_name", read_only=True, default="")
    category_name = serializers.CharField(source="category.name_en", read_only=True, default="")

    class Meta:
        model = Post
        fields = "__all__"
        read_only_fields = ["author"]


class AlbumSerializer(AdminSerializer):
    media_kinds = {"cover": "image"}
    photo_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Album
        fields = "__all__"


class PhotoSerializer(AdminSerializer):
    media_kinds = {"image": "image"}

    class Meta:
        model = Photo
        fields = "__all__"


class VideoSerializer(AdminSerializer):
    media_kinds = {"file": "video", "poster": "image"}

    class Meta:
        model = Video
        fields = "__all__"

    def validate_youtube_id(self, value):
        value = value.strip()
        if not value:
            return value
        found = YOUTUBE_ID.search(value)
        if found:
            return found.group(1)
        if re.fullmatch(r"[A-Za-z0-9_-]{11}", value):
            return value
        raise serializers.ValidationError("Paste a YouTube link or the 11-character video ID.")

    def validate(self, attrs):
        attrs = super().validate(attrs)
        get = lambda k: attrs.get(k, getattr(self.instance, k, None))  # noqa: E731
        if get("source") == Video.Source.YOUTUBE and not get("youtube_id"):
            raise serializers.ValidationError({"youtube_id": "Add the YouTube link."})
        if get("source") == Video.Source.UPLOAD and not get("file"):
            raise serializers.ValidationError({"file": "Choose the uploaded video file."})
        return attrs


class DocumentSerializer(AdminSerializer):
    media_kinds = {"file": "document"}

    class Meta:
        model = Document
        fields = "__all__"


class AchievementSerializer(AdminSerializer):
    media_kinds = {"image": "image"}

    class Meta:
        model = Achievement
        fields = "__all__"


class EnquirySerializer(serializers.ModelSerializer):
    handled_by_name = serializers.CharField(source="handled_by.full_name", read_only=True, default="")

    class Meta:
        model = Enquiry
        exclude = ["ip_address"]
        read_only_fields = ["name", "email", "phone", "subject", "message", "language", "handled_by", "created_at"]


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = ["id", "actor_email", "action", "object_type", "object_id", "summary", "ip_address", "created_at"]
