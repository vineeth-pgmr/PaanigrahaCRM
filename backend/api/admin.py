from datetime import timezone, timedelta
from django.contrib import admin

from .models import EmployeeProfile, InventoryItem

IST_TZ = timezone(timedelta(hours=5, minutes=30))


@admin.register(EmployeeProfile)
class EmployeeProfileAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'employee_id',
        'full_name',
        'role',
        'office_location',
        'created_by_display',
        'created_at_display',
    )
    list_filter = (
        'created_at',
        'created_by',
        'role',
        'office_location',
        'department',
    )
    search_fields = (
        'employee_id',
        'full_name',
        'user__username',
        'phone_number',
        'created_by__username',
        'created_by__first_name',
        'created_by__last_name',
    )
    readonly_fields = ('created_at', 'created_by')
    date_hierarchy = 'created_at'

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('user', 'office_location', 'department', 'created_by')

    def save_model(self, request, obj, form, change):
        if not change and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

    @admin.display(description='Created By', ordering='created_by')
    def created_by_display(self, obj):
        if not obj.created_by:
            return '—'
        name = obj.created_by.get_full_name().strip()
        if name:
            return f"{name} ({obj.created_by.username})"
        return obj.created_by.username

    @admin.display(description='Created At (Date & Time)', ordering='created_at')
    def created_at_display(self, obj):
        if not obj.created_at:
            return '—'
        local_time = obj.created_at.astimezone(IST_TZ)
        return local_time.strftime('%d-%m-%Y %I:%M %p')


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'item_type',
        'model_number',
        'serial_number',
        'office_location',
        'amount',
        'created_by_display',
        'created_at_display',
    )
    list_filter = (
        'created_at',
        'created_by',
        'item_type',
        'office_location',
    )
    search_fields = (
        'model_number',
        'serial_number',
        'item_type',
        'created_by__username',
        'created_by__first_name',
        'created_by__last_name',
    )
    readonly_fields = ('created_at', 'updated_at', 'created_by')
    date_hierarchy = 'created_at'

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('office_location', 'created_by')

    def save_model(self, request, obj, form, change):
        if not change and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)

    @admin.display(description='Created By', ordering='created_by')
    def created_by_display(self, obj):
        if not obj.created_by:
            return '—'
        name = obj.created_by.get_full_name().strip()
        if name:
            return f"{name} ({obj.created_by.username})"
        return obj.created_by.username

    @admin.display(description='Created At (Date & Time)', ordering='created_at')
    def created_at_display(self, obj):
        if not obj.created_at:
            return '—'
        local_time = obj.created_at.astimezone(IST_TZ)
        return local_time.strftime('%d-%m-%Y %I:%M %p')

