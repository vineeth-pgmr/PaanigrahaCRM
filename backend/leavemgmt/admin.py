from django.contrib import admin
from .models import LeaveAuthorityConfig, LeaveRequest


@admin.register(LeaveAuthorityConfig)
class LeaveAuthorityConfigAdmin(admin.ModelAdmin):
    list_display = ('id', 'is_global_default', 'department', 'office_location', 'recommending_authority', 'approving_authority', 'updated_at')
    list_filter = ('is_global_default', 'department', 'office_location')
    search_fields = ('recommending_authority__full_name', 'approving_authority__full_name')


@admin.register(LeaveRequest)
class LeaveRequestAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'employee',
        'leave_type',
        'duration_type',
        'start_date',
        'end_date',
        'total_days',
        'status',
        'recommending_authority',
        'recommended_by',
        'approving_authority',
        'approved_by',
        'created_at',
    )
    list_filter = ('status', 'leave_type', 'duration_type', 'start_date', 'created_at')
    search_fields = ('employee__full_name', 'employee__employee_id', 'reason', 'recommendation_remarks', 'approval_remarks', 'rejection_reason')
    readonly_fields = ('created_at', 'updated_at', 'recommended_at', 'approved_at', 'rejected_at')
