from django.contrib import admin

from .models import EmployeeProfile, InventoryItem


@admin.register(EmployeeProfile)
class EmployeeProfileAdmin(admin.ModelAdmin):
    list_display = ('full_name', 'user', 'date_of_birth', 'phone_number')
    search_fields = ('full_name', 'user__username', 'phone_number')


@admin.register(InventoryItem)
class InventoryItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'item_type', 'model_number', 'serial_number', 'office_location')
    list_filter = ('item_type', 'office_location')
    search_fields = ('index_no', 'model_number', 'serial_number')
