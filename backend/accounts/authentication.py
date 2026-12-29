from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken


class VersionedJWTAuthentication(JWTAuthentication):
    """Rejects tokens issued before the user's sessions were revoked."""

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if validated_token.get("tv") != user.token_version:
            raise InvalidToken("Session has been revoked.")
        return user


def issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    refresh["tv"] = user.token_version
    return str(refresh.access_token), str(refresh)
