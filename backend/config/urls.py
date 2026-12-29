from django.conf import settings
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve


def healthz(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/healthz", healthz),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/public/", include("content.urls_public")),
    path("api/v1/admin/", include("content.urls_admin")),
]

# Local development only: in production media is served by Cloud Storage.
if settings.DEBUG and not settings.GCS_BUCKET_NAME:
    urlpatterns += [re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
