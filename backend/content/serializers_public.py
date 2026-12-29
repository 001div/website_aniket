import re

from rest_framework import serializers

from enquiries.models import Enquiry

from .models import Achievement, Album, Announcement, Banner, Category, Document, Photo, Post, Profile, SiteSettings, Video


def pick(obj, field, lang):
    other = "hi" if lang == "en" else "en"
    return getattr(obj, f"{field}_{lang}") or getattr(obj, f"{field}_{other}")


def media(asset, lang="en"):
    if asset is None:
        return None
    return {
        "url": asset.file.url,
        "thumb": asset.thumb.url if asset.thumb else asset.file.url,
        "width": asset.width,
        "height": asset.height,
        "alt": pick(asset, "alt", lang),
        "name": asset.original_name,
        "size": asset.size,
    }


class LocalizedSerializer(serializers.ModelSerializer):
    """Adds `localized` text fields (one language) and `media_fields` objects."""

    localized = ()
    media_fields = ()

    def to_representation(self, obj):
        data = super().to_representation(obj)
        lang = self.context.get("lang", "en")
        for field in self.localized:
            data[field] = pick(obj, field, lang)
        for field in self.media_fields:
            data[field] = media(getattr(obj, field), lang)
        return data


class SiteSerializer(LocalizedSerializer):
    localized = ("site_name", "tagline", "meta_description", "address", "office_hours")
    media_fields = ("logo",)

    class Meta:
        model = SiteSettings
        fields = ["phone", "whatsapp", "email", "facebook_url", "x_url", "instagram_url", "youtube_url"]


class ProfileSerializer(LocalizedSerializer):
    localized = ("name", "designation", "intro", "biography", "mission", "vision")
    media_fields = ("portrait",)

    class Meta:
        model = Profile
        fields = ["updated_at"]

    def to_representation(self, obj):
        data = super().to_representation(obj)
        lang = self.context.get("lang", "en")
        data["highlights"] = [
            {"value": h.get("value", ""), "label": h.get(f"label_{lang}") or h.get("label_en", "")}
            for h in obj.highlights
            if isinstance(h, dict)
        ]
        return data


class BannerSerializer(LocalizedSerializer):
    localized = ("title", "subtitle", "link_label")
    media_fields = ("image",)

    class Meta:
        model = Banner
        fields = ["id", "link_url"]


class AnnouncementSerializer(LocalizedSerializer):
    localized = ("text",)

    class Meta:
        model = Announcement
        fields = ["id", "link_url", "starts_at"]


class CategorySerializer(LocalizedSerializer):
    localized = ("name",)

    class Meta:
        model = Category
        fields = ["slug"]


class PostListSerializer(LocalizedSerializer):
    localized = ("title", "summary", "location")
    media_fields = ("cover",)
    category = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ["slug", "published_at", "is_featured", "category"]

    def get_category(self, obj):
        return CategorySerializer(obj.category, context=self.context).data if obj.category else None


class PostDetailSerializer(PostListSerializer):
    localized = ("title", "summary", "location", "body")

    class Meta(PostListSerializer.Meta):
        fields = PostListSerializer.Meta.fields + ["updated_at"]


class AlbumListSerializer(LocalizedSerializer):
    localized = ("title", "description")
    photo_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Album
        fields = ["slug", "event_date", "photo_count"]

    def to_representation(self, obj):
        data = super().to_representation(obj)
        cover = obj.cover
        if cover is None:
            first = obj.photos.select_related("image").first()
            cover = first.image if first else None
        data["cover"] = media(cover, self.context.get("lang", "en"))
        return data


class PhotoSerializer(LocalizedSerializer):
    localized = ("caption",)
    media_fields = ("image",)

    class Meta:
        model = Photo
        fields = ["id"]


class AlbumDetailSerializer(AlbumListSerializer):
    photos = PhotoSerializer(many=True, read_only=True)

    class Meta(AlbumListSerializer.Meta):
        fields = AlbumListSerializer.Meta.fields + ["photos"]


class VideoSerializer(LocalizedSerializer):
    localized = ("title", "description")
    media_fields = ("file", "poster")

    class Meta:
        model = Video
        fields = ["id", "source", "youtube_id", "published_at"]


class DocumentSerializer(LocalizedSerializer):
    localized = ("title", "description")
    media_fields = ("file",)

    class Meta:
        model = Document
        fields = ["id", "published_at"]


class AchievementSerializer(LocalizedSerializer):
    localized = ("title", "description", "issuer")
    media_fields = ("image",)

    class Meta:
        model = Achievement
        fields = ["id", "date"]


class EnquiryCreateSerializer(serializers.ModelSerializer):
    # Honeypot: real visitors never see or fill this field.
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = Enquiry
        fields = ["name", "email", "phone", "subject", "message", "language", "website"]
        extra_kwargs = {"message": {"min_length": 10, "max_length": 5000}, "name": {"min_length": 2}}

    def validate_phone(self, value):
        if value and not re.fullmatch(r"[0-9+\-() ]{7,20}", value):
            raise serializers.ValidationError("Enter a valid phone number.")
        return value

    def validate_language(self, value):
        return value if value in ("en", "hi") else "en"

    def validate(self, attrs):
        if not attrs.get("email") and not attrs.get("phone"):
            raise serializers.ValidationError({"email": "Give an email address or a phone number so we can reply."})
        return attrs
