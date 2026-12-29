"""
Upload validation. Files are identified by their bytes, never by the name or
Content-Type the browser sent; images are re-encoded, which drops EXIF/GPS
data and anything hidden inside the original file; stored names are random.
"""
import io
import os
import uuid

from django.conf import settings
from django.core.files.base import ContentFile
from django.utils import timezone
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

from .models import MediaAsset

Image.MAX_IMAGE_PIXELS = 50_000_000  # refuse decompression bombs
MAX_EDGE, THUMB_EDGE = 2560, 720

IMAGE_EXT = {"jpg", "jpeg", "png", "webp"}
DOCUMENT_EXT = {"pdf", "docx", "xlsx", "pptx"}
VIDEO_EXT = {"mp4", "webm"}


def _sniff(head, ext):
    if ext == "pdf":
        return head.startswith(b"%PDF-")
    if ext in ("docx", "xlsx", "pptx"):
        return head.startswith(b"PK\x03\x04")
    if ext == "mp4":
        return head[4:8] == b"ftyp"
    if ext == "webm":
        return head.startswith(b"\x1a\x45\xdf\xa3")
    return False


def _path(kind, ext):
    now = timezone.now()
    return f"{kind}/{now:%Y/%m}/{uuid.uuid4().hex}.{ext}"


def _webp(img, edge):
    img = img.copy()
    img.thumbnail((edge, edge), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=84, method=4)
    return ContentFile(buf.getvalue()), img.size


def store_upload(upload, user, alt_en="", alt_hi=""):
    name = os.path.basename(upload.name or "file")[:255]
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext in IMAGE_EXT:
        kind = MediaAsset.Kind.IMAGE
    elif ext in DOCUMENT_EXT:
        kind = MediaAsset.Kind.DOCUMENT
    elif ext in VIDEO_EXT:
        kind = MediaAsset.Kind.VIDEO
    else:
        allowed = ", ".join(sorted(IMAGE_EXT | DOCUMENT_EXT | VIDEO_EXT))
        raise ValidationError({"file": f"This file type is not allowed. Allowed types: {allowed}."})

    limit = settings.UPLOAD_LIMITS_MB[kind]
    if upload.size > limit * 1024 * 1024:
        raise ValidationError({"file": f"This {kind} is larger than the {limit} MB limit."})

    asset = MediaAsset(kind=kind, original_name=name, uploaded_by=user, alt_en=alt_en[:200], alt_hi=alt_hi[:200])

    if kind == MediaAsset.Kind.IMAGE:
        try:
            Image.open(upload).verify()
            upload.seek(0)
            img = ImageOps.exif_transpose(Image.open(upload))
            img = img.convert("RGBA" if "A" in img.getbands() or img.mode == "P" else "RGB")
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
            raise ValidationError({"file": "This file is not a valid image."})
        full, (asset.width, asset.height) = _webp(img, MAX_EDGE)
        thumb, _ = _webp(img, THUMB_EDGE)
        asset.size = full.size
        asset.file.save(_path(kind, "webp"), full, save=False)
        asset.thumb.save(_path(kind, "webp").replace(".webp", "_t.webp"), thumb, save=False)
    else:
        head = upload.read(16)
        upload.seek(0)
        if not _sniff(head, ext):
            raise ValidationError({"file": f"The contents of this file do not match a .{ext} file."})
        asset.size = upload.size
        asset.file.save(_path(kind, ext), upload, save=False)

    asset.save()
    return asset
