from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.deconstruct import deconstructible


@deconstructible
class RandomName:
    """Stores uploads under a random name, so names never clash or leak details."""

    def __init__(self, folder):
        self.folder = folder

    def __call__(self, instance, filename):
        return f"{self.folder}/{uuid4().hex}{Path(filename).suffix.lower()}"


class PrivateStorage(FileSystemStorage):
    """Files with no public URL. Views must check permission and stream them."""

    @property
    def base_location(self):
        return settings.PRIVATE_MEDIA_ROOT

    @property
    def location(self):
        return str(Path(self.base_location).resolve())

    def url(self, name):
        raise ValueError("Private files have no URL")


def private_storage():
    return PrivateStorage()
