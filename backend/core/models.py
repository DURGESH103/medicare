from django.db import models
from django.utils import timezone


class StoredFile(models.Model):
    """
    An upload kept in the database, for hosts whose disk is emptied on every
    restart. Used only with FILE_STORAGE=database, see core/files.py.
    """

    name = models.CharField(max_length=255)
    # Private files are prescriptions. The public /media/ address never returns them.
    is_private = models.BooleanField(default=False)
    content = models.BinaryField()
    size = models.PositiveIntegerField()
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["is_private", "name"], name="stored_file_name")]

    def __str__(self):
        return self.name
