import re

from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import Image


def validate_phone(value):
    if not re.fullmatch(settings.PHONE_PATTERN, value):
        raise ValidationError("Enter a 10-digit mobile number")


def validate_postal_code(value):
    if not re.fullmatch(settings.POSTAL_CODE_PATTERN, value):
        raise ValidationError("Enter a 6-digit PIN code")


def _check_size(file, max_mb):
    if file.size > max_mb * 1024 * 1024:
        raise ValidationError(f"Use a file smaller than {max_mb} MB")


def _image_format(file):
    """The real format from the file's contents, whatever its name or stated type."""
    try:
        file.seek(0)
        with Image.open(file) as image:
            image.verify()
            return image.format
    except Exception:  # Pillow raises many types for damaged or hostile files
        return None
    finally:
        file.seek(0)


def validate_image(file):
    if getattr(file, "_committed", False):
        return  # already stored and checked
    _check_size(file, settings.IMAGE_MAX_MB)
    if _image_format(file) not in {"JPEG", "PNG", "WEBP"}:
        raise ValidationError("Use a JPG, PNG or WebP image")


def prescription_extension(file):
    """Checks an uploaded prescription and returns a safe extension for it."""
    _check_size(file, settings.PRESCRIPTION_MAX_MB)
    file.seek(0)
    is_pdf = file.read(5) == b"%PDF-"
    file.seek(0)
    if is_pdf:
        return ".pdf"
    extension = {"JPEG": ".jpg", "PNG": ".png"}.get(_image_format(file))
    if not extension:
        raise ValidationError("Use a JPG, PNG or PDF file")
    return extension
