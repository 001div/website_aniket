from datetime import timedelta

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from audit.utils import AuditedModelMixin, log

from . import mfa
from .authentication import issue_tokens
from .models import User
from .permissions import ResourcePermission
from .serializers import MeSerializer, UserSerializer

TICKET_SALT = "auth-ticket"
TICKET_MAX_AGE = 300  # seconds to finish the MFA step after the password step
GENERIC_LOGIN_ERROR = "Incorrect email or password."


def _ticket(user, stage):
    return signing.dumps({"uid": user.pk, "stage": stage, "tv": user.token_version}, salt=TICKET_SALT)


def _user_from_ticket(request, stage):
    try:
        data = signing.loads(request.data.get("ticket", ""), salt=TICKET_SALT, max_age=TICKET_MAX_AGE)
    except signing.BadSignature:
        raise ValidationError({"detail": "This sign-in attempt has expired. Start again."})
    user = User.objects.filter(pk=data.get("uid"), is_active=True).first()
    if not user or data.get("stage") != stage or data.get("tv") != user.token_version:
        raise ValidationError({"detail": "This sign-in attempt has expired. Start again."})
    if user.locked_until and user.locked_until > timezone.now():
        raise ValidationError({"detail": "Too many failed attempts. Try again in a few minutes."})
    return user


def _register_failure(user):
    user.failed_attempts += 1
    if user.failed_attempts >= settings.LOGIN_MAX_FAILURES:
        user.locked_until = timezone.now() + timedelta(minutes=settings.LOGIN_LOCK_MINUTES)
        user.failed_attempts = 0
    user.save(update_fields=["failed_attempts", "locked_until"])


def _set_refresh_cookie(response, refresh):
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        refresh,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite="Strict",
        path="/api/v1/auth",
    )


def _session_response(request, user, extra=None):
    user.failed_attempts = 0
    user.locked_until = None
    user.last_login = timezone.now()
    user.save(update_fields=["failed_attempts", "locked_until", "last_login"])
    access, refresh = issue_tokens(user)
    response = Response({"access": access, "user": MeSerializer(user).data, **(extra or {})})
    _set_refresh_cookie(response, refresh)
    response["Cache-Control"] = "no-store"
    return response


class PublicAuthView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []


class LoginView(PublicAuthView):
    """Step 1: password. Never issues a session — MFA is always required."""

    throttle_scope = "login"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        user = User.objects.filter(email=email).first()
        if user is None:
            User().set_password(password)  # equalise timing with the real check
            raise ValidationError({"detail": GENERIC_LOGIN_ERROR})
        if user.locked_until and user.locked_until > timezone.now():
            raise ValidationError({"detail": "Too many failed attempts. Try again in a few minutes."})
        if not user.is_active or not user.check_password(password):
            _register_failure(user)
            log(request, "login_failed", summary=email, actor=user)
            raise ValidationError({"detail": GENERIC_LOGIN_ERROR})
        if not settings.REQUIRE_MFA:
            log(request, "login", actor=user)
            return _session_response(request, user, {"next": "done"})
        if user.mfa_enabled:
            return Response({"next": "mfa", "ticket": _ticket(user, "mfa")})
        return Response({"next": "mfa_setup", "ticket": _ticket(user, "setup")})


class MfaSetupView(PublicAuthView):
    """Step 2a (first sign-in): create a TOTP secret to scan."""

    throttle_scope = "mfa"

    def post(self, request):
        user = _user_from_ticket(request, "setup")
        if user.mfa_enabled:
            raise ValidationError({"detail": "Two-step verification is already set up."})
        secret, uri = mfa.new_secret(user)
        return Response({"secret": secret, "otpauth_uri": uri})


class MfaActivateView(PublicAuthView):
    """Step 2b (first sign-in): confirm the first code and start the session."""

    throttle_scope = "mfa"

    def post(self, request):
        user = _user_from_ticket(request, "setup")
        if user.mfa_enabled or not user.mfa_secret:
            raise ValidationError({"detail": "Start two-step verification setup again."})
        if not mfa.verify_totp(user, request.data.get("code", "")):
            _register_failure(user)
            raise ValidationError({"detail": "That code is not correct. Check the time on your phone and try again."})
        user.mfa_enabled = True
        user.save(update_fields=["mfa_enabled"])
        codes = mfa.generate_recovery_codes(user)
        log(request, "mfa_enabled", actor=user)
        log(request, "login", actor=user)
        return _session_response(request, user, {"recovery_codes": codes})


class MfaVerifyView(PublicAuthView):
    """Step 2: TOTP code (or a one-time recovery code)."""

    throttle_scope = "mfa"

    def post(self, request):
        user = _user_from_ticket(request, "mfa")
        code = str(request.data.get("code", "")).strip()
        ok = mfa.verify_totp(user, code) or ("-" in code and mfa.use_recovery_code(user, code))
        if not ok:
            _register_failure(user)
            log(request, "mfa_failed", actor=user)
            raise ValidationError({"detail": "That code is not correct."})
        log(request, "login", actor=user)
        return _session_response(request, user)


def _require_ajax(request):
    # A custom header cannot be sent cross-site without a CORS preflight, which
    # this API never grants; together with SameSite=Strict this blocks CSRF.
    if request.headers.get("X-Requested-With") != "XMLHttpRequest":
        raise ValidationError({"detail": "Bad request."})
    origin = request.headers.get("Origin")
    if origin and settings.SITE_ORIGINS and origin not in settings.SITE_ORIGINS:
        raise ValidationError({"detail": "Bad request."})


class RefreshView(PublicAuthView):
    def post(self, request):
        _require_ajax(request)
        raw = request.COOKIES.get(settings.REFRESH_COOKIE_NAME)
        try:
            old = RefreshToken(raw)
            user = User.objects.get(pk=old["user_id"], is_active=True)
            if old.get("tv") != user.token_version:
                raise TokenError("revoked")
            old.blacklist()
        except (TokenError, User.DoesNotExist, KeyError, TypeError):
            response = Response({"detail": "Signed out."}, status=status.HTTP_401_UNAUTHORIZED)
            response.delete_cookie(settings.REFRESH_COOKIE_NAME, path="/api/v1/auth")
            return response
        access, refresh = issue_tokens(user)
        response = Response({"access": access, "user": MeSerializer(user).data})
        _set_refresh_cookie(response, refresh)
        response["Cache-Control"] = "no-store"
        return response


class LogoutView(PublicAuthView):
    def post(self, request):
        _require_ajax(request)
        try:
            RefreshToken(request.COOKIES.get(settings.REFRESH_COOKIE_NAME)).blacklist()
        except (TokenError, TypeError):
            pass
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.delete_cookie(settings.REFRESH_COOKIE_NAME, path="/api/v1/auth")
        return response


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if not user.check_password(str(request.data.get("current_password", ""))):
            raise ValidationError({"current_password": "Current password is not correct."})
        new = str(request.data.get("new_password", ""))
        try:
            validate_password(new, user)
        except DjangoValidationError as exc:
            raise ValidationError({"new_password": list(exc.messages)})
        user.set_password(new)
        user.must_change_password = False
        user.token_version += 1  # signs out every other session
        user.save()
        log(request, "password_changed")
        return _session_response(request, user)


class UserViewSet(AuditedModelMixin, viewsets.ModelViewSet):
    """Administrator accounts. Super Admins only."""

    resource = "users"
    permission_classes = [ResourcePermission]
    serializer_class = UserSerializer
    queryset = User.objects.all()
    pagination_class = None

    def perform_destroy(self, instance):
        if instance.pk == self.request.user.pk:
            raise ValidationError({"detail": "You cannot delete your own account."})
        if instance.role == "super_admin" and not User.objects.filter(
            role="super_admin", is_active=True
        ).exclude(pk=instance.pk).exists():
            raise ValidationError({"detail": "The last Super Admin cannot be deleted."})
        super().perform_destroy(instance)

    @action(detail=True, methods=["post"], url_path="reset-mfa")
    def reset_mfa(self, request, pk=None):
        """Forces the user to enrol a new authenticator at next sign-in."""
        user = self.get_object()
        user.mfa_secret, user.mfa_enabled, user.recovery_codes = "", False, []
        user.mfa_last_step = 0
        user.token_version += 1
        user.save()
        log(request, "mfa_reset", user)
        return Response(UserSerializer(user).data)
