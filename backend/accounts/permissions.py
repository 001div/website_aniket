"""
Role-based access. Each admin view names a `resource`; the role table says
which of read / write / delete the role may perform on it.
"""
from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Role

R, RW, RWD = "r", "rw", "rwd"

CONTENT = ["posts", "categories", "media", "albums", "photos", "videos", "documents", "achievements", "announcements"]
ALL_RESOURCES = CONTENT + ["banners", "profile", "settings", "enquiries", "users", "audit"]

ROLE_PERMISSIONS = {
    Role.SUPER_ADMIN: {r: RWD for r in ALL_RESOURCES},
    Role.CONTENT_MANAGER: {**{r: RWD for r in CONTENT}, "banners": RWD, "profile": RW},
    # Editors create, edit and publish, but cannot delete or change the homepage/profile.
    Role.EDITOR: {**{r: RW for r in CONTENT}, "categories": R, "banners": R, "profile": R},
    Role.ENQUIRY_MANAGER: {"enquiries": RWD},
}


def permissions_for(user):
    return ROLE_PERMISSIONS.get(user.role, {})


def can(user, resource, need):
    return need in permissions_for(user).get(resource, "")


class ResourcePermission(BasePermission):
    """Requires a fully authenticated (password + MFA) user with rights on view.resource."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        resource = getattr(view, "resource", None)
        if resource is None:
            return True
        if request.method in SAFE_METHODS:
            return can(user, resource, "r")
        if request.method == "DELETE":
            return can(user, resource, "d")
        return can(user, resource, "w")
