import base64
import hashlib
import secrets

import pyotp
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password


def _fernet():
    key = hashlib.sha256(settings.MFA_ENCRYPTION_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def new_secret(user):
    secret = pyotp.random_base32()
    user.mfa_secret = _fernet().encrypt(secret.encode()).decode()
    user.mfa_enabled = False
    user.save(update_fields=["mfa_secret", "mfa_enabled"])
    uri = pyotp.TOTP(secret).provisioning_uri(name=user.email, issuer_name=settings.MFA_ISSUER)
    return secret, uri


def _secret(user):
    try:
        return _fernet().decrypt(user.mfa_secret.encode()).decode()
    except (InvalidToken, ValueError):
        return None


def verify_totp(user, code):
    """True if `code` is valid now (±1 step) and has not been used before."""
    secret = _secret(user)
    code = "".join(ch for ch in str(code) if ch.isdigit())
    if not secret or len(code) != 6:
        return False
    totp = pyotp.TOTP(secret)
    import time

    now_step = int(time.time()) // totp.interval
    for step in (now_step - 1, now_step, now_step + 1):
        if step > user.mfa_last_step and secrets.compare_digest(totp.at(step * totp.interval), code):
            user.mfa_last_step = step
            user.save(update_fields=["mfa_last_step"])
            return True
    return False


def generate_recovery_codes(user, count=8):
    codes = [f"{secrets.token_hex(3)}-{secrets.token_hex(3)}" for _ in range(count)]
    user.recovery_codes = [make_password(c) for c in codes]
    user.save(update_fields=["recovery_codes"])
    return codes


def use_recovery_code(user, code):
    code = str(code).strip().lower()
    for hashed in user.recovery_codes:
        if check_password(code, hashed):
            user.recovery_codes = [h for h in user.recovery_codes if h != hashed]
            user.save(update_fields=["recovery_codes"])
            return True
    return False
