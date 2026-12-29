from rest_framework.throttling import BaseThrottle

from .models import AuditLog


def client_ip(request):
    # Reuses DRF's proxy-aware logic (honours NUM_PROXIES).
    return BaseThrottle().get_ident(request) or None


def log(request, action, obj=None, summary="", actor=None):
    user = actor or (request.user if getattr(request.user, "is_authenticated", False) else None)
    AuditLog.objects.create(
        actor=user,
        actor_email=getattr(user, "email", "") or "",
        action=action,
        object_type=obj._meta.label if obj is not None else "",
        object_id=str(obj.pk) if obj is not None and obj.pk else "",
        summary=(summary or (str(obj) if obj is not None else ""))[:255],
        ip_address=client_ip(request),
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:255],
    )


class AuditedModelMixin:
    """Add to a ModelViewSet to record create / update / delete."""

    def perform_create(self, serializer):
        obj = serializer.save()
        log(self.request, "create", obj)

    def perform_update(self, serializer):
        obj = serializer.save()
        log(self.request, "update", obj)

    def perform_destroy(self, instance):
        log(self.request, "delete", instance)
        instance.delete()
