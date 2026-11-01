from datetime import timezone, timedelta
from django.contrib import admin

from .models import SalesEntry, SalesPlan


@admin.register(SalesPlan)
class SalesPlanAdmin(admin.ModelAdmin):
    list_display = ('name', 'amount', 'duration_months')
    search_fields = ('name',)


@admin.register(SalesEntry)
class SalesEntryAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'sale_date',
        'receipt_number',
        'client_name',
        'office_location',
        'plan',
        'amount',
        'cre',
        'assigned_to',
        'created_by_display',
        'created_at_display',
        'payment_status',
    )
    list_filter = (
        'created_at',
        'created_by',
        'payment_status',
        'payment_method',
        'office_location',
        'plan',
    )
    search_fields = (
        'receipt_number',
        'payor_name',
        'client_name',
        'cre__full_name',
        'assigned_to__full_name',
        'created_by__username',
        'created_by__first_name',
        'created_by__last_name',
    )
    readonly_fields = ('created_at', 'created_by')
    date_hierarchy = 'created_at'

    fieldsets = (
        ('Sale Information', {
            'fields': (
                'sale_date',
                'receipt_number',
                'payor_name',
                'client_name',
                'mobile_number',
                'address',
                'office_location',
            ),
        }),
        ('Plan & Financial Details', {
            'fields': (
                'plan',
                'plan_expiry_date',
                'amount',
                'amount_received',
                'refund_amount',
                'payment_status',
                'payment_method',
            ),
        }),
        ('Staff Assignment', {
            'fields': (
                'cre',
                'assigned_to',
            ),
        }),
        ('Audit Log (Created By & Timestamp)', {
            'fields': (
                'created_by',
                'created_at',
                'deleted_at',
            ),
        }),
    )

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related(
            'plan',
            'office_location',
            'cre',
            'assigned_to',
            'created_by',
        )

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
        # Format in Indian Standard Time (UTC+5:30)
        ist_tz = timezone(timedelta(hours=5, minutes=30))
        local_time = obj.created_at.astimezone(ist_tz)
        return local_time.strftime('%d-%m-%Y %I:%M %p')

