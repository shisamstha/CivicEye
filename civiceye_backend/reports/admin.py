# civiceye_backend/reports/admin.py

from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.hashers import make_password
from accounts.models import StaffProfile
from .models import Department, Report, ReportComment


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display  = ['name', 'category', 'email', 'staff_user']
    list_filter   = ['category']

    def save_model(self, request, obj, form, change):
        """
        Auto-creates a staff User account and StaffProfile when a Department is
        saved without a linked staff_user, and keeps StaffProfile.department in sync.
        Default password for auto-created staff is 'CivicEye@2024'.
        """
        if not obj.pk and not obj.staff_user:
            username = obj.email or f"{obj.category}_staff"
            if not User.objects.filter(username=username).exists():
                staff = User.objects.create(
                    username=username,
                    email=obj.email,
                    password=make_password('CivicEye@2024'),
                    is_staff=False,
                    is_active=True,
                )
                obj.staff_user = staff
        super().save_model(request, obj, form, change)
        if obj.staff_user:
            StaffProfile.objects.update_or_create(
                user=obj.staff_user,
                defaults={'department': obj.category, 'created_by': request.user},
            )


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display  = ['title', 'category', 'status', 'department', 'is_sos', 'created_at']
    list_filter   = ['status', 'category', 'department', 'is_sos']
    search_fields = ['title', 'description', 'location']
    readonly_fields = ['ai_detected', 'created_at', 'updated_at']


@admin.register(ReportComment)
class ReportCommentAdmin(admin.ModelAdmin):
    list_display = ['report', 'author', 'created_at']
    