from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage, Storage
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


@deconstructible
class DatabaseStorage(Storage):
    """Keeps uploads in the database, next to the records they belong to."""

    is_private = False

    @property
    def files(self):
        from .models import StoredFile  # apps are not loaded yet when settings import this module

        return StoredFile.objects.filter(is_private=self.is_private)

    def _save(self, name, content):
        content.seek(0)
        data = content.read()
        self.files.create(name=name, is_private=self.is_private, content=data, size=len(data))
        return name

    def _open(self, name, mode="rb"):
        content = self.files.filter(name=name).values_list("content", flat=True).first()
        if content is None:
            raise FileNotFoundError(name)
        return ContentFile(bytes(content), name=name)

    def exists(self, name):
        return self.files.filter(name=name).exists()

    def delete(self, name):
        self.files.filter(name=name).delete()

    def size(self, name):
        size = self.files.filter(name=name).values_list("size", flat=True).first()
        if size is None:
            raise FileNotFoundError(name)
        return size

    def url(self, name):
        return settings.MEDIA_URL + name


class PrivateDatabaseStorage(DatabaseStorage):
    """Prescriptions in the database. No public URL, as with PrivateStorage."""

    is_private = True

    def url(self, name):
        raise ValueError("Private files have no URL")


def private_storage():
    return PrivateDatabaseStorage() if settings.FILES_IN_DATABASE else PrivateStorage()
