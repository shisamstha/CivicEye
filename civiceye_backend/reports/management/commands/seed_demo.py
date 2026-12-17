from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from accounts.models import StaffProfile
from reports.models import Department, Report, ReportComment


DEPARTMENTS = [
    ("electricity", "Electricity & Street Lighting", "electricity@civiceye.np"),
    ("water",       "Water & Drainage",              "water@civiceye.np"),
    ("garbage",     "Solid Waste & Sanitation",      "garbage@civiceye.np"),
    ("roads",       "Roads & Public Works",          "roads@civiceye.np"),
    ("vandalism",   "Public Safety & Vandalism",     "vandalism@civiceye.np"),
    ("other",       "General / Other",               "other@civiceye.np"),
    ("police",      "Police",                        "police@civiceye.np"),
    ("fire",        "Fire Department",               "fire@civiceye.np"),
    ("ambulance",   "Ambulance / EMS",               "ambulance@civiceye.np"),
    ("disaster",    "Disaster Management",           "disaster@civiceye.np"),
]

DEFAULT_PASSWORD = "CivicEye@2024"


class Command(BaseCommand):
    help = "Seed departments, staff accounts, admin user, and sample citizen demo data (idempotent)."

    def handle(self, *args, **options):
        admin_user = User.objects.filter(is_superuser=True).first()
        if not admin_user:
            admin_user = User.objects.create_superuser(
                username="admin",
                email="admin@civiceye.np",
                password=DEFAULT_PASSWORD,
            )
            self.stdout.write(self.style.SUCCESS("Created superuser: admin (password: CivicEye@2024)"))

        for category, name, default_email in DEPARTMENTS:
            dept, dept_created = Department.objects.get_or_create(
                category=category,
                defaults={"name": name, "email": default_email},
            )
            if dept_created:
                self.stdout.write(f"  + Created department: {dept.name} ({category})")

            if not dept.staff_user:
                staff_user, user_created = User.objects.get_or_create(
                    username=default_email,
                    defaults={"email": default_email, "is_active": True},
                )
                if user_created:
                    staff_user.set_password(DEFAULT_PASSWORD)
                    staff_user.save()
                dept.staff_user = staff_user
                if not dept.email:
                    dept.email = default_email
                dept.save()
                self.stdout.write(f"  + Linked staff user: {default_email} -> {dept.name}")

            StaffProfile.objects.update_or_create(
                user=dept.staff_user,
                defaults={"department": dept.category, "created_by": admin_user},
            )

        demo_email = "demo@civiceye.np"
        demo_user, created = User.objects.get_or_create(
            username=demo_email,
            defaults={"email": demo_email, "is_active": True},
        )
        if created:
            demo_user.set_password(DEFAULT_PASSWORD)
            demo_user.save()
            self.stdout.write(self.style.SUCCESS(f"Created demo citizen: {demo_email}"))

        if Report.objects.filter(user=demo_user).count() == 0:
            roads_dept = Department.objects.filter(category="roads").first()
            elec_dept = Department.objects.filter(category="electricity").first()
            water_dept = Department.objects.filter(category="water").first()
            police_dept = Department.objects.filter(category="police").first()

            r1 = Report.objects.create(
                user=demo_user,
                department=roads_dept,
                title="Deep Pothole near Main Chowk",
                description="Large pothole causing traffic congestion and hazard for two-wheelers.",
                location="New Baneshwor, Kathmandu",
                category="roads",
                status="in_progress",
                ai_detected=True,
                latitude=27.6915,
                longitude=85.3420,
            )
            if roads_dept and roads_dept.staff_user:
                ReportComment.objects.create(
                    report=r1,
                    author=roads_dept.staff_user,
                    text="Inspection team dispatched. Asphalt patching scheduled for tomorrow morning.",
                )

            Report.objects.create(
                user=demo_user,
                department=elec_dept,
                title="Street Light Not Working",
                description="Three consecutive street lights out along the main lane.",
                location="Patan Dhoka, Lalitpur",
                category="electricity",
                status="resolved",
                ai_detected=True,
                latitude=27.6745,
                longitude=85.3206,
            )
            Report.objects.create(
                user=demo_user,
                department=water_dept,
                title="Leaking Water Pipe on Sidewalk",
                description="Continuous clean water leakage near community tap.",
                location="Lazimpat, Kathmandu",
                category="water",
                status="pending",
                ai_detected=True,
                latitude=27.7215,
                longitude=85.3200,
            )
            if police_dept and not Report.objects.filter(department=police_dept, is_sos=True).exists():
                Report.objects.create(
                    user=demo_user,
                    department=police_dept,
                    title="SOS — Police Emergency",
                    description="Sample SOS alert for emergency dashboard demo.",
                    location="Durbar Marg, Kathmandu",
                    category="police",
                    status="in_progress",
                    is_sos=True,
                    latitude=27.7110,
                    longitude=85.3177,
                )
            self.stdout.write(self.style.SUCCESS("Seeded sample reports for demo@civiceye.np"))

        self.stdout.write(self.style.SUCCESS("CivicEye seed_demo complete!"))
