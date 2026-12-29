from django.urls import path
from rest_framework.routers import SimpleRouter

from accounts.views import UserViewSet

from . import views_admin as v

router = SimpleRouter(trailing_slash=False)
router.register("media", v.MediaViewSet)
router.register("banners", v.BannerViewSet)
router.register("announcements", v.AnnouncementViewSet)
router.register("categories", v.CategoryViewSet)
router.register("posts", v.PostViewSet)
router.register("albums", v.AlbumViewSet)
router.register("photos", v.PhotoViewSet)
router.register("videos", v.VideoViewSet)
router.register("documents", v.DocumentViewSet)
router.register("achievements", v.AchievementViewSet)
router.register("enquiries", v.EnquiryViewSet, basename="enquiry")
router.register("users", UserViewSet)

urlpatterns = [
    path("me", v.MeView.as_view()),
    path("dashboard", v.DashboardView.as_view()),
    path("settings", v.SiteSettingsView.as_view()),
    path("profile", v.ProfileView.as_view()),
    path("audit", v.AuditLogList.as_view()),
] + router.urls
