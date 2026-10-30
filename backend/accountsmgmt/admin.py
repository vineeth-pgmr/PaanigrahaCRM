from django.contrib import admin

from .models import SalesEntry, SalesPlan


@admin.register(SalesPlan)
class SalesPlanAdmin(admin.ModelAdmin):
    list_display = ('name', 'amount', 'duration_days')
    search_fields = ('name',)


@admin.register(SalesEntry)
class SalesEntryAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'sale_date',
        'receipt_number',
        'client_name',
        'plan',
        'amount',
        'cre',
        'payment_status',
    )
    list_filter = ('payment_status', 'plan')
    search_fields = ('receipt_number', 'payor_name', 'client_name', 'cre__full_name')
