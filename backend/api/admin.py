from django.contrib import admin

from .models import EmployeeProfile


@admin.register(EmployeeProfile)
class EmployeeProfileAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'user', 'date_of_birth', 'phone_number')
    search_fields = ('full_name', 'user__username', 'phone_number')
