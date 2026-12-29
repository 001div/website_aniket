from collections import defaultdict

from django.db.models import Count, Q
from django.db.models.functions import ExtractMonth, ExtractYear
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from audit.utils import client_ip
from enquiries.services import notify_new_enquiry

from . import serializers_public as s
from .models import Achievement, Album, Announcement, Banner, Category, Document, Post, Profile, SiteSettings, Video


class PublicMixin:
    permission_classes = [AllowAny]
    authentication_classes = []

    @property
    def lang(self):
        return "hi" if self.request.query_params.get("lang") == "hi" else "en"

    def get_serializer_context(self):
        return {"request": self.request, "lang": self.lang}

    def ctx(self):
        return {"lang": self.lang}

    def period(self, qs, field):
        """Optional ?year=&month= filter used by the archive."""
        year, month = self.request.query_params.get("year"), self.request.query_params.get("month")
        if year and year.isdigit():
            qs = qs.filter(**{f"{field}__year": int(year)})
            if month and month.isdigit():
                qs = qs.filter(**{f"{field}__month": int(month)})
        return qs


def live_albums():
    return Album.objects.filter(is_published=True).select_related("cover").annotate(photo_count=Count("photos"))


def live_videos():
    return Video.objects.filter(is_published=True, published_at__lte=timezone.now()).select_related("file", "poster")


def live_documents():
    return Document.objects.filter(is_published=True, published_at__lte=timezone.now()).select_related("file")


def live_posts():
    return Post.live().select_related("cover", "category")


class SiteView(PublicMixin, APIView):
    """Everything the header and footer need, in one request."""

    def get(self, request):
        profile = Profile.load()
        return Response(
            {
                "settings": s.SiteSerializer(SiteSettings.load(), context=self.ctx()).data,
                "profile": {
                    "name": s.pick(profile, "name", self.lang),
                    "designation": s.pick(profile, "designation", self.lang),
                },
                "announcements": s.AnnouncementSerializer(Announcement.current()[:5], many=True, context=self.ctx()).data,
            }
        )


class HomeView(PublicMixin, APIView):
    def get(self, request):
        c = self.ctx()
        return Response(
            {
                "profile": s.ProfileSerializer(Profile.load(), context=c).data,
                "banners": s.BannerSerializer(
                    Banner.objects.filter(is_active=True).select_related("image")[:6], many=True, context=c
                ).data,
                "posts": s.PostListSerializer(live_posts()[:7], many=True, context=c).data,
                "albums": s.AlbumListSerializer(live_albums()[:5], many=True, context=c).data,
                "videos": s.VideoSerializer(live_videos()[:3], many=True, context=c).data,
                "achievements": s.AchievementSerializer(
                    Achievement.objects.filter(is_published=True).select_related("image")[:4], many=True, context=c
                ).data,
            }
        )


class ProfileView(PublicMixin, APIView):
    def get(self, request):
        return Response(s.ProfileSerializer(Profile.load(), context=self.ctx()).data)


class CategoryList(PublicMixin, generics.ListAPIView):
    serializer_class = s.CategorySerializer
    pagination_class = None
    queryset = Category.objects.filter(posts__status="published").distinct()


class PostList(PublicMixin, generics.ListAPIView):
    serializer_class = s.PostListSerializer

    def get_queryset(self):
        qs = self.period(live_posts(), "published_at")
        p = self.request.query_params
        if p.get("category"):
            qs = qs.filter(category__slug=p["category"])
        if p.get("q"):
            q = p["q"][:80]
            qs = qs.filter(
                Q(title_en__icontains=q) | Q(title_hi__icontains=q) | Q(summary_en__icontains=q) | Q(summary_hi__icontains=q)
            )
        return qs


class PostDetail(PublicMixin, generics.RetrieveAPIView):
    serializer_class = s.PostDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return live_posts()

    def retrieve(self, request, *args, **kwargs):
        post = self.get_object()
        data = self.get_serializer(post).data
        more = live_posts().exclude(pk=post.pk)
        if post.category_id:
            more = more.filter(category_id=post.category_id)
        data["related"] = s.PostListSerializer(more[:3], many=True, context=self.ctx()).data
        return Response(data)


class AlbumList(PublicMixin, generics.ListAPIView):
    serializer_class = s.AlbumListSerializer

    def get_queryset(self):
        return self.period(live_albums(), "event_date")


class AlbumDetail(PublicMixin, generics.RetrieveAPIView):
    serializer_class = s.AlbumDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return live_albums().prefetch_related("photos__image")


class VideoList(PublicMixin, generics.ListAPIView):
    serializer_class = s.VideoSerializer

    def get_queryset(self):
        return self.period(live_videos(), "published_at")


class DocumentList(PublicMixin, generics.ListAPIView):
    serializer_class = s.DocumentSerializer

    def get_queryset(self):
        return self.period(live_documents(), "published_at")


class AchievementList(PublicMixin, generics.ListAPIView):
    serializer_class = s.AchievementSerializer
    pagination_class = None
    queryset = Achievement.objects.filter(is_published=True).select_related("image")


class ArchiveSummary(PublicMixin, APIView):
    """Counts of published items per month, newest first."""

    def get(self, request):
        months = defaultdict(lambda: {"posts": 0, "albums": 0, "videos": 0, "documents": 0})
        sources = [
            ("posts", Post.live(), "published_at"),
            ("albums", Album.objects.filter(is_published=True), "event_date"),
            ("videos", live_videos(), "published_at"),
            ("documents", live_documents(), "published_at"),
        ]
        for key, qs, field in sources:
            rows = (
                qs.order_by()
                .annotate(y=ExtractYear(field), m=ExtractMonth(field))
                .values("y", "m")
                .annotate(n=Count("pk"))
            )
            for row in rows:
                months[(row["y"], row["m"])][key] = row["n"]
        years = defaultdict(list)
        for (y, m), counts in sorted(months.items(), reverse=True):
            years[y].append({"month": m, **counts})
        return Response([{"year": y, "months": ms} for y, ms in years.items()])


class EnquiryCreate(PublicMixin, generics.CreateAPIView):
    serializer_class = s.EnquiryCreateSerializer
    throttle_scope = "enquiry"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        if data.pop("website", ""):
            # Bot filled the hidden field: answer as if it worked, store nothing.
            return Response({"ok": True}, status=status.HTTP_201_CREATED)
        enquiry = serializer.Meta.model.objects.create(ip_address=client_ip(request), **data)
        notify_new_enquiry(enquiry)
        return Response({"ok": True}, status=status.HTTP_201_CREATED)
