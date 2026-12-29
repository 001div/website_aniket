from django.urls import path

from . import views_public as v

urlpatterns = [
    path("site", v.SiteView.as_view()),
    path("home", v.HomeView.as_view()),
    path("profile", v.ProfileView.as_view()),
    path("categories", v.CategoryList.as_view()),
    path("posts", v.PostList.as_view()),
    path("posts/<slug:slug>", v.PostDetail.as_view()),
    path("albums", v.AlbumList.as_view()),
    path("albums/<slug:slug>", v.AlbumDetail.as_view()),
    path("videos", v.VideoList.as_view()),
    path("documents", v.DocumentList.as_view()),
    path("achievements", v.AchievementList.as_view()),
    path("archive", v.ArchiveSummary.as_view()),
    path("enquiries", v.EnquiryCreate.as_view()),
]
