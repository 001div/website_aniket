from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Role, User
from .permissions import permissions_for


class MeSerializer(serializers.ModelSerializer):
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "role", "must_change_password", "permissions"]

    def get_permissions(self, user):
        return permissions_for(user)


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ["id", "email", "full_name", "role", "is_active", "mfa_enabled", "last_login", "created_at", "password"]
        read_only_fields = ["mfa_enabled", "last_login", "created_at"]

    def validate_email(self, value):
        return value.lower()

    def validate(self, attrs):
        user = self.instance
        role = attrs.get("role", getattr(user, "role", None))
        active = attrs.get("is_active", getattr(user, "is_active", True))
        supers = User.objects.filter(role=Role.SUPER_ADMIN, is_active=True)
        if user:
            supers = supers.exclude(pk=user.pk)
        if role == Role.SUPER_ADMIN and active and supers.count() >= settings.MAX_SUPER_ADMINS:
            raise serializers.ValidationError(
                {"role": f"Only {settings.MAX_SUPER_ADMINS} active Super Admins are allowed."}
            )
        was_super = user and user.role == Role.SUPER_ADMIN and user.is_active
        if was_super and (role != Role.SUPER_ADMIN or not active) and supers.count() == 0:
            raise serializers.ValidationError({"role": "The last Super Admin cannot be demoted or deactivated."})
        if not user and not attrs.get("password"):
            raise serializers.ValidationError({"password": "A temporary password is required."})
        if attrs.get("password"):
            validate_password(attrs["password"], user or User(email=attrs.get("email", "")))
        return attrs

    def create(self, validated):
        password = validated.pop("password")
        return User.objects.create_user(password=password, must_change_password=True, **validated)

    def update(self, user, validated):
        password = validated.pop("password", None)
        revoke = password or validated.get("is_active") is False or validated.get("role", user.role) != user.role
        for key, value in validated.items():
            setattr(user, key, value)
        if password:
            user.set_password(password)
            user.must_change_password = True
        if revoke:
            user.token_version += 1
        user.save()
        return user
