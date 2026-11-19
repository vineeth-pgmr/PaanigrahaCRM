from decimal import Decimal
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from api.models import EmployeeProfile, OrganizationOption


class LeaveAuthorityConfig(models.Model):
    """
    Authority configuration for recommending and approving leave requests.
    Admin can configure global default or specific authorities per department / office location.
    """
    recommending_authority = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='configured_recommending_configs',
        help_text='Primary authority designated to review and recommend leave requests.',
    )
    recommending_authority_2 = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='configured_secondary_recommending_configs',
        help_text='Additional / secondary recommending authority (optional).',
    )
    approving_authority = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='configured_approving_configs',
        help_text='Final authority designated to approve or reject leave requests.',
    )
    department = models.ForeignKey(
        OrganizationOption,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='department_leave_configs',
        limit_choices_to={'category': OrganizationOption.Category.DEPARTMENT},
    )
    office_location = models.ForeignKey(
        OrganizationOption,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='office_leave_configs',
        limit_choices_to={'category': OrganizationOption.Category.OFFICE_LOCATION},
    )
    is_global_default = models.BooleanField(
        default=False,
        help_text='If checked, this is the default authority configuration across all departments and offices.',
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-is_global_default', 'id')

    def __str__(self):
        rec = self.recommending_authority.full_name if self.recommending_authority else 'Unset'
        rec2 = f", {self.recommending_authority_2.full_name}" if self.recommending_authority_2 else ""
        appr = self.approving_authority.full_name if self.approving_authority else 'Unset'
        scope = 'Global Default' if self.is_global_default else (
            f"Dept: {self.department.name if self.department else 'Any'} · "
            f"Office: {self.office_location.name if self.office_location else 'Any'}"
        )
        return f'{scope} (Recommenders: {rec}{rec2}, Approver: {appr})'


class LeaveRequest(models.Model):
    class LeaveType(models.TextChoices):
        CASUAL = 'casual', 'Casual Leave (CL)'
        SICK = 'sick', 'Sick Leave (SL)'
        ANNUAL = 'annual', 'Annual / Privilege Leave (PL)'
        EMERGENCY = 'emergency', 'Emergency Leave'
        UNPAID = 'unpaid', 'Loss of Pay / Unpaid'
        OTHER = 'other', 'Other'

    class DurationType(models.TextChoices):
        FULL_DAY = 'full', 'Full Day'
        HALF_DAY = 'half', 'Half Day'

    class HalfDayPeriod(models.TextChoices):
        MORNING = 'morning', 'First Half (Morning)'
        AFTERNOON = 'afternoon', 'Second Half (Afternoon)'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending Recommendation'
        RECOMMENDED = 'recommended', 'Recommended (Pending Approval)'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
        CANCELLED = 'cancelled', 'Cancelled'

    employee = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.CASCADE,
        related_name='leave_requests',
    )
    leave_type = models.CharField(
        max_length=30,
        choices=LeaveType.choices,
        default=LeaveType.CASUAL,
    )
    duration_type = models.CharField(
        max_length=20,
        choices=DurationType.choices,
        default=DurationType.FULL_DAY,
    )
    half_day_period = models.CharField(
        max_length=20,
        choices=HalfDayPeriod.choices,
        blank=True,
        null=True,
    )
    start_date = models.DateField()
    end_date = models.DateField()
    total_days = models.DecimalField(
        max_digits=4,
        decimal_places=1,
        default=Decimal('1.0'),
        validators=[MinValueValidator(Decimal('0.5'))],
    )
    reason = models.TextField()

    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.PENDING,
    )

    # Authority assignment
    recommending_authority = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_assigned_to_recommend',
    )
    recommending_authority_2 = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_assigned_to_secondary_recommend',
    )
    approving_authority = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_assigned_to_approve',
    )

    # Recommendation
    recommended_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_recommended_by_user',
    )
    recommended_at = models.DateTimeField(null=True, blank=True)
    recommendation_remarks = models.TextField(blank=True, default='')

    # Approval
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_approved_by_user',
    )
    approved_at = models.DateTimeField(null=True, blank=True)
    approval_remarks = models.TextField(blank=True, default='')

    # Rejection
    rejected_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='leaves_rejected_by_user',
    )
    rejected_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)
        indexes = [
            models.Index(fields=['employee', 'status']),
            models.Index(fields=['start_date', 'end_date']),
        ]

    def __str__(self):
        return f'{self.employee.full_name} ({self.start_date} to {self.end_date}) - {self.status}'
