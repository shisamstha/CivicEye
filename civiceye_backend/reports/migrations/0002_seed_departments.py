# Generated manually — ensures AI categories map to a Department row for routing.

from django.db import migrations


def seed_departments(apps, schema_editor):
    Department = apps.get_model("reports", "Department")
    rows = [
        ("Electricity & Street Lighting", "electricity"),
        ("Water & Drainage", "water"),
        ("Solid Waste & Sanitation", "garbage"),
        ("Roads & Public Works", "roads"),
        ("Public Safety & Vandalism", "vandalism"),
        ("General / Other", "other"),
    ]
    for name, category in rows:
        Department.objects.get_or_create(
            category=category,
            defaults={"name": name},
        )


class Migration(migrations.Migration):

    dependencies = [
        ("reports", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_departments, migrations.RunPython.noop),
    ]
