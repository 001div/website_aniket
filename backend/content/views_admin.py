from django.db.models import Count, Q
from rest_framework import generics, mixins, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import ResourcePermission, can
from accounts.serializers import MeSerializer
from audit.models import AuditLog
from audit.utils import AuditedModelMixin, log
from enquiries.models import Enquiry

from . import serializers_admin as s
from .models import (
    Achievement, Album, Announcement, Banner, Category, Document, MediaAsset, Photo, Post, Profile, SiteSettings, Video,
)
from .uploads import store_upload


class AdminViewSet(AuditedModelMixin, viewsets.ModelViewSet):
    """ModelViewSet + role check + audit trail + `?q=` search and exact filters."""

    permission_classes = [ResourcePermission]
    search_fields = ()
    filter_fields = ()

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params
        q = params.get("q", "").strip()[:80]
        if q and self.search_fields:
            cond = Q()
            for field in self.search_fields:
                cond |= Q(**{f"{field}__icontains": q})
            qs = qs.filter(cond)
        for field in self.filter_fields:
            if params.get(field):
                qs = qs.filter(**{field: params[field]})
        return qs


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user, data = request.user, {}
        if can(user, "posts", "r"):
            data["posts"] = {
                "published": Post.objects.filter(status="published").count(),
                "drafts": Post.objects.filter(status="draft").count(),
            }
            data["recent_posts"] = s.PostSerializer(Post.objects.order_by("-updated_at")[:5], many=True).data
            data["media"] = {r["kind"]: r["n"] for r in MediaAsset.objects.values("kind").annotate(n=Count("pk"))}
            data["albums"] = Album.objects.count()
        if can(user, "enquiries", "r"):
            data["enquiries"] = {
                "new": Enquiry.objects.filter(status="new").count(),
                "in_progress": Enquiry.objects.filter(status="in_progress").count(),
            }
            data["recent_enquiries"] = s.EnquirySerializer(Enquiry.objects.exclude(status="spam")[:5], many=True).data
        return Response(data)


class SingletonView(generics.RetrieveUpdateAPIView):
    permission_classes = [ResourcePermission]
    model = None
    http_method_names = ["get", "patch", "put", "head", "options"]

    def get_object(self):
        return self.model.load()

    def perform_update(self, serializer):
        log(self.request, "update", serializer.save())


class SiteSettingsView(SingletonView):
    resource, model, serializer_class = "settings", SiteSettings, s.SiteSettingsSerializer


class ProfileView(SingletonView):
    resource, model, serializer_class = "profile", Profile, s.ProfileSerializer


class MediaViewSet(AdminViewSet):
    resource = "media"
    queryset = MediaAsset.objects.all()
    serializer_class = s.MediaAssetSerializer
    search_fields = ("original_name", "alt_en", "alt_hi")
    filter_fields = ("kind",)
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def create(self, request, *args, **kwargs):
        upload = request.FILES.get("file")
        if upload is None:
            raise ValidationError({"file": "Choose a file to upload."})
        asset = store_upload(upload, request.user, request.data.get("alt_en", ""), request.data.get("alt_hi", ""))
        log(request, "upload", asset)
        return Response(self.get_serializer(asset).data, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        for rel in instance._meta.get_fields(include_hidden=True):
            if rel.auto_created and rel.is_relation and rel.related_model is not None:
                if rel.related_model.objects.filter(**{rel.field.name: instance}).exists():
                    name = rel.related_model._meta.verbose_name
                    raise ValidationError({"detail": f"This file is in use by a {name}. Remove it there first."})
        super().perform_destroy(instance)


class BannerViewSet(AdminViewSet):
    resource = "banners"
    queryset = Banner.objects.select_related("image")
    serializer_class = s.BannerSerializer
    pagination_class = None


class AnnouncementViewSet(AdminViewSet):
    resource = "announcements"
    queryset = Announcement.objects.all()
    serializer_class = s.AnnouncementSerializer
    search_fields = ("text_en", "text_hi")


class CategoryViewSet(AdminViewSet):
    resource = "categories"
    queryset = Category.objects.all()
    serializer_class = s.CategorySerializer
    pagination_class = None


class PostViewSet(AdminViewSet):
    resource = "posts"
    queryset = Post.objects.select_related("cover", "category", "author")
    serializer_class = s.PostSerializer
    search_fields = ("title_en", "title_hi", "slug")
    filter_fields = ("status", "category")

    def perform_create(self, serializer):
        post = serializer.save(author=self.request.user)
        log(self.request, "publish" if post.status == "published" else "create", post)

    def perform_update(self, serializer):
        was = serializer.instance.status
        post = serializer.save()
        log(self.request, "publish" if (was, post.status) == ("draft", "published") else "update", post)


class AlbumViewSet(AdminViewSet):
    resource = "albums"
    queryset = Album.objects.select_related("cover").annotate(photo_count=Count("photos"))
    serializer_class = s.AlbumSerializer
    search_fields = ("title_en", "title_hi")


class PhotoViewSet(AdminViewSet):
    resource = "photos"
    queryset = Photo.objects.select_related("image")
    serializer_class = s.PhotoSerializer
    filter_fields = ("album",)
    pagination_class = None

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == "list" and not self.request.query_params.get("album"):
            return qs.none()  # photos are always listed per album
        return qs


class VideoViewSet(AdminViewSet):
    resource = "videos"
    queryset = Video.objects.select_related("file", "poster")
    serializer_class = s.VideoSerializer
    search_fields = ("title_en", "title_hi")


class DocumentViewSet(AdminViewSet):
    resource = "documents"
    queryset = Document.objects.select_related("file")
    serializer_class = s.DocumentSerializer
    search_fields = ("title_en", "title_hi")


class AchievementViewSet(AdminViewSet):
    resource = "achievements"
    queryset = Achievement.objects.select_related("image")
    serializer_class = s.AchievementSerializer
    search_fields = ("title_en", "title_hi")


class EnquiryViewSet(
    AuditedModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
    mixins.DestroyModelMixin, viewsets.GenericViewSet,
):
    resource = "enquiries"
    permission_classes = [ResourcePermission]
    serializer_class = s.EnquirySerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = Enquiry.objects.select_related("handled_by")
        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status=params["status"])
        q = params.get("q", "").strip()[:80]
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(subject__icontains=q) | Q(email__icontains=q) | Q(phone__icontains=q))
        return qs

    def perform_update(self, serializer):
        log(self.request, "update", serializer.save(handled_by=self.request.user))


class AuditLogList(generics.ListAPIView):
    resource = "audit"
    permission_classes = [ResourcePermission]
    serializer_class = s.AuditLogSerializer
    queryset = AuditLog.objects.all()

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("action"):
            qs = qs.filter(action=self.request.query_params["action"])
        return qs
