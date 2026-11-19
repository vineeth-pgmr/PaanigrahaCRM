from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers
from api.models import EmployeeProfile, OrganizationOption
from .models import LeaveAuthorityConfig, LeaveRequest


class LeaveAuthorityConfigSerializer(serializers.ModelSerializer):
    recommending_authority_id = serializers.PrimaryKeyRelatedField(
        source='recommending_authority',
        queryset=EmployeeProfile.objects.filter(user__is_active=True, deleted_at__isnull=True),
        allow_null=True,
        required=False,
    )
    recommending_authority_name = serializers.CharField(
        source='recommending_authority.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    recommending_authority_2_id = serializers.PrimaryKeyRelatedField(
        source='recommending_authority_2',
        queryset=EmployeeProfile.objects.filter(user__is_active=True, deleted_at__isnull=True),
        allow_null=True,
        required=False,
    )
    recommending_authority_2_name = serializers.CharField(
        source='recommending_authority_2.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    approving_authority_id = serializers.PrimaryKeyRelatedField(
        source='approving_authority',
        queryset=EmployeeProfile.objects.filter(user__is_active=True, deleted_at__isnull=True),
        allow_null=True,
        required=False,
    )
    approving_authority_name = serializers.CharField(
        source='approving_authority.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    department_id = serializers.PrimaryKeyRelatedField(
        source='department',
        queryset=OrganizationOption.objects.filter(category=OrganizationOption.Category.DEPARTMENT),
        allow_null=True,
        required=False,
    )
    department_name = serializers.CharField(
        source='department.name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    office_location_id = serializers.PrimaryKeyRelatedField(
        source='office_location',
        queryset=OrganizationOption.objects.filter(category=OrganizationOption.Category.OFFICE_LOCATION),
        allow_null=True,
        required=False,
    )
    office_location_name = serializers.CharField(
        source='office_location.name',
        read_only=True,
        allow_null=True,
        default=None,
    )

    class Meta:
        model = LeaveAuthorityConfig
        fields = (
            'id',
            'recommending_authority_id',
            'recommending_authority_name',
            'recommending_authority_2_id',
            'recommending_authority_2_name',
            'approving_authority_id',
            'approving_authority_name',
            'department_id',
            'department_name',
            'office_location_id',
            'office_location_name',
            'is_global_default',
            'updated_at',
        )


class LeaveRequestSerializer(serializers.ModelSerializer):
    employee_id = serializers.IntegerField(source='employee.id', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_id', read_only=True)
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_username = serializers.CharField(source='employee.user.username', read_only=True)
    employee_designation = serializers.CharField(source='employee.designation', read_only=True)
    employee_department = serializers.CharField(
        source='employee.department.name',
        read_only=True,
        allow_null=True,
        default='',
    )
    employee_office_location = serializers.CharField(
        source='employee.office_location.name',
        read_only=True,
        allow_null=True,
        default='',
    )
    employee_avatar = serializers.SerializerMethodField()

    end_date = serializers.DateField(required=False, allow_null=True)
    half_day_period = serializers.CharField(required=False, allow_null=True, allow_blank=True)

    leave_type_label = serializers.CharField(source='get_leave_type_display', read_only=True)
    duration_type_label = serializers.CharField(source='get_duration_type_display', read_only=True)
    half_day_period_label = serializers.CharField(source='get_half_day_period_display', read_only=True, allow_null=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    recommending_authority_name = serializers.CharField(
        source='recommending_authority.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    recommending_authority_2_name = serializers.CharField(
        source='recommending_authority_2.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    recommended_by_name = serializers.SerializerMethodField()
    approving_authority_name = serializers.CharField(
        source='approving_authority.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    approved_by_name = serializers.SerializerMethodField()
    rejected_by_name = serializers.SerializerMethodField()

    can_recommend = serializers.SerializerMethodField()
    can_approve = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = LeaveRequest
        fields = (
            'id',
            'employee_id',
            'employee_code',
            'employee_name',
            'employee_username',
            'employee_designation',
            'employee_department',
            'employee_office_location',
            'employee_avatar',
            'leave_type',
            'leave_type_label',
            'duration_type',
            'duration_type_label',
            'half_day_period',
            'half_day_period_label',
            'start_date',
            'end_date',
            'total_days',
            'reason',
            'status',
            'status_label',
            'recommending_authority_id',
            'recommending_authority_name',
            'recommending_authority_2_id',
            'recommending_authority_2_name',
            'recommended_by_name',
            'recommended_at',
            'recommendation_remarks',
            'approving_authority_id',
            'approving_authority_name',
            'approved_by_name',
            'approved_at',
            'approval_remarks',
            'rejected_by_name',
            'rejected_at',
            'rejection_reason',
            'can_recommend',
            'can_approve',
            'can_cancel',
            'can_delete',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'employee_id',
            'status',
            'recommending_authority_id',
            'recommended_by',
            'recommended_at',
            'approving_authority_id',
            'approved_by',
            'approved_at',
            'rejected_by',
            'rejected_at',
            'created_at',
            'updated_at',
        )

    def get_employee_avatar(self, obj):
        if obj.employee and obj.employee.profile_picture:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.employee.profile_picture.url)
            return obj.employee.profile_picture.url
        return None

    def get_recommended_by_name(self, obj):
        if not obj.recommended_by:
            return None
        try:
            if hasattr(obj.recommended_by, 'employee_profile') and obj.recommended_by.employee_profile.full_name:
                return obj.recommended_by.employee_profile.full_name
        except Exception:
            pass
        name = obj.recommended_by.get_full_name().strip()
        return name if name else obj.recommended_by.username

    def get_approved_by_name(self, obj):
        if not obj.approved_by:
            return None
        try:
            if hasattr(obj.approved_by, 'employee_profile') and obj.approved_by.employee_profile.full_name:
                return obj.approved_by.employee_profile.full_name
        except Exception:
            pass
        name = obj.approved_by.get_full_name().strip()
        return name if name else obj.approved_by.username

    def get_rejected_by_name(self, obj):
        if not obj.rejected_by:
            return None
        try:
            if hasattr(obj.rejected_by, 'employee_profile') and obj.rejected_by.employee_profile.full_name:
                return obj.rejected_by.employee_profile.full_name
        except Exception:
            pass
        name = obj.rejected_by.get_full_name().strip()
        return name if name else obj.rejected_by.username

    def _get_current_user_and_profile(self):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None, None
        user = request.user
        try:
            profile = user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None
        return user, profile

    def get_can_recommend(self, obj):
        if obj.status != LeaveRequest.Status.PENDING:
            return False
        user, profile = self._get_current_user_and_profile()
        if not user:
            return False
        if user.is_staff or user.is_superuser or (profile and profile.role == EmployeeProfile.Role.ADMIN):
            return True
        if profile and (
            obj.recommending_authority_id == profile.id
            or (obj.recommending_authority_2_id and obj.recommending_authority_2_id == profile.id)
        ):
            return True
        if profile and obj.employee:
            from .views import resolve_authorities_for_employee
            rec1, rec2, _ = resolve_authorities_for_employee(obj.employee)
            if (rec1 and rec1.id == profile.id) or (rec2 and rec2.id == profile.id):
                return True
        return False

    def get_can_approve(self, obj):
        if obj.status not in (LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED):
            return False
        user, profile = self._get_current_user_and_profile()
        if not user:
            return False
        if user.is_staff or user.is_superuser or (profile and profile.role == EmployeeProfile.Role.ADMIN):
            return True
        if profile and obj.approving_authority_id == profile.id:
            return True
        if profile and obj.employee:
            from .views import resolve_authorities_for_employee
            _, _, appr = resolve_authorities_for_employee(obj.employee)
            if appr and appr.id == profile.id:
                return True
        return False

    def get_can_cancel(self, obj):
        if obj.status not in (LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED):
            return False
        user, profile = self._get_current_user_and_profile()
        if not user:
            return False
        if profile and obj.employee_id == profile.id:
            return True
        return False

    def get_can_delete(self, obj):
        user, profile = self._get_current_user_and_profile()
        if not user:
            return False
        return bool(user.is_staff or user.is_superuser or (profile and profile.role == EmployeeProfile.Role.ADMIN))

    def validate(self, attrs):
        duration_type = attrs.get('duration_type', LeaveRequest.DurationType.FULL_DAY)
        start_date = attrs.get('start_date')
        end_date = attrs.get('end_date')

        if duration_type == LeaveRequest.DurationType.HALF_DAY:
            half_day_period = attrs.get('half_day_period')
            if not half_day_period:
                attrs['half_day_period'] = LeaveRequest.HalfDayPeriod.MORNING
            attrs['end_date'] = start_date
            attrs['total_days'] = Decimal('0.5')
        else:
            if not end_date:
                end_date = start_date
                attrs['end_date'] = end_date
            if end_date < start_date:
                raise serializers.ValidationError({'end_date': 'End date cannot be earlier than start date.'})
            days = (end_date - start_date).days + 1
            attrs['total_days'] = Decimal(str(days))
            attrs['half_day_period'] = None

        return attrs
