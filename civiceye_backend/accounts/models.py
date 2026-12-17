# civiceye_backend/accounts/models.py

from django.contrib.auth.models import User
from django.db import models

# NOTE: These choices are for StaffProfile (accounts app).
# The Department model in reports/models.py has its own CATEGORY_CHOICES
# — make sure to add the 4 new categories there too (see below).

DEPARTMENT_CHOICES = [
    ('electricity', 'Electricity'),
    ('water',       'Water'),
    ('garbage',     'Garbage'),
    ('roads',       'Roads'),
    ('vandalism',   'Vandalism'),
    ('other',       'Other'),
    # ── NEW: SOS-specific emergency departments ──────────────────────────
    ('police',      'Police'),
    ('fire',        'Fire'),
    ('ambulance',   'Ambulance'),
    ('disaster',    'Disaster Management'),
]


class StaffProfile(models.Model):
    user       = models.OneToOneField(User, on_delete=models.CASCADE, related_name='staff_profile')
    department = models.CharField(max_length=50, choices=DEPARTMENT_CHOICES)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name='created_staff'
    )

    def __str__(self):
        return f"{self.user.email} — {self.department}"