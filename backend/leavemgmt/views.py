import calendar
import csv
from datetime import date, datetime, timedelta
from decimal import Decimal
from io import StringIO
from django.contrib.auth import get_user_model
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import EmployeeProfile, OrganizationOption
from api.views import IsAdministrator, user_role
from notifications.services import send_notification
from .models import LeaveAuthorityConfig, LeaveRequest
from .serializers import LeaveAuthorityConfigSerializer, LeaveRequestSerializer

User = get_user_model()


def resolve_authorities_for_employee(employee):
    """
    Finds the designated recommending and approving authorities for an employee.
    Returns: (rec_auth, rec_auth_2, appr_auth)
    Priority:
    1. Matching office location configuration (e.g. Kozhikode office)
    2. Matching department configuration
    3. Global default configuration
    4. First available configuration or fallback to admin
    """
    rec_auth = None
    rec_auth_2 = None
    appr_auth = None

    # 1. Matching office location configuration
    if employee.office_location:
        loc_config = LeaveAuthorityConfig.objects.filter(office_location=employee.office_location).first()
        if loc_config:
            if loc_config.recommending_authority:
                rec_auth = loc_config.recommending_authority
            if loc_config.recommending_authority_2:
                rec_auth_2 = loc_config.recommending_authority_2
            if loc_config.approving_authority:
                appr_auth = loc_config.approving_authority

    # 2. Matching department configuration if either authority is still unset
    if (not rec_auth or not appr_auth) and employee.department:
        dept_config = LeaveAuthorityConfig.objects.filter(department=employee.department).first()
        if dept_config:
            if not rec_auth and dept_config.recommending_authority:
                rec_auth = dept_config.recommending_authority
            if not rec_auth_2 and dept_config.recommending_authority_2:
                rec_auth_2 = dept_config.recommending_authority_2
            if not appr_auth and dept_config.approving_authority:
                appr_auth = dept_config.approving_authority

    # 3. Global default configuration if either authority is still unset
    if not rec_auth or not appr_auth:
        default_config = LeaveAuthorityConfig.objects.filter(is_global_default=True).first()
        if default_config:
            if not rec_auth and default_config.recommending_authority:
                rec_auth = default_config.recommending_authority
            if not rec_auth_2 and default_config.recommending_authority_2:
                rec_auth_2 = default_config.recommending_authority_2
            if not appr_auth and default_config.approving_authority:
                appr_auth = default_config.approving_authority

    # 4. Fallback to any configured authority or admin profile
    if not rec_auth or not appr_auth:
        any_config = LeaveAuthorityConfig.objects.exclude(
            recommending_authority__isnull=True,
            approving_authority__isnull=True,
        ).first()
        if any_config:
            rec_auth = rec_auth or any_config.recommending_authority
            rec_auth_2 = rec_auth_2 or any_config.recommending_authority_2
            appr_auth = appr_auth or any_config.approving_authority

    if not rec_auth or not appr_auth:
        admin_profile = EmployeeProfile.objects.filter(
            role=EmployeeProfile.Role.ADMIN,
            user__is_active=True,
            deleted_at__isnull=True,
        ).first()
        rec_auth = rec_auth or admin_profile
        appr_auth = appr_auth or admin_profile

    return rec_auth, rec_auth_2, appr_auth


def is_leave_manager(user):
    """
    Check if user has management-level access to leave records:
    - Superusers, staff, admins
    - Managers
    - Team leaders
    - Accounts department (department 'Accounts', designation 'Accountant', or sales access)
    - Recommending or approving authorities (configured in LeaveAuthorityConfig or on any LeaveRequest)
    """
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser or user.is_staff:
        return True
    try:
        profile = user.employee_profile
    except EmployeeProfile.DoesNotExist:
        return False

    if profile.role in [EmployeeProfile.Role.ADMIN, EmployeeProfile.Role.MANAGER, EmployeeProfile.Role.TEAM_LEADER]:
        return True

    dept_name = (profile.department.name if profile.department else '').strip().lower()
    desig = (profile.designation or '').strip().lower()
    if dept_name == 'accounts' or desig == 'accountant' or profile.can_manage_sales or profile.can_manage_employee_directory:
        return True

    if (
        LeaveAuthorityConfig.objects.filter(
            Q(recommending_authority=profile)
            | Q(recommending_authority_2=profile)
            | Q(approving_authority=profile)
        ).exists()
        or LeaveRequest.objects.filter(
            Q(recommending_authority=profile)
            | Q(recommending_authority_2=profile)
            | Q(approving_authority=profile)
        ).exists()
    ):
        return True

    return False


class LeaveRequestListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        role = user_role(request.user)
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        queryset = LeaveRequest.objects.select_related(
            'employee',
            'employee__user',
            'employee__department',
            'employee__office_location',
            'recommending_authority',
            'recommending_authority_2',
            'approving_authority',
            'recommended_by',
            'approved_by',
            'rejected_by',
        )

        scope = request.query_params.get('scope', 'all')
        has_manager_access = is_leave_manager(request.user)

        if not has_manager_access:
            if scope == 'mine':
                queryset = queryset.filter(employee=profile) if profile else queryset.none()
            else:
                if profile:
                    queryset = queryset.filter(
                        Q(employee=profile)
                        | Q(recommending_authority=profile)
                        | Q(recommending_authority_2=profile)
                        | Q(approving_authority=profile)
                    )
                else:
                    queryset = queryset.none()
        else:
            if scope == 'mine':
                if profile:
                    queryset = queryset.filter(employee=profile)
                else:
                    queryset = queryset.none()
            elif scope == 'pending_my_action':
                if profile:
                    direct_filter = (
                        (Q(status=LeaveRequest.Status.PENDING) & (Q(recommending_authority=profile) | Q(recommending_authority_2=profile)))
                        | Q(status=LeaveRequest.Status.RECOMMENDED, approving_authority=profile)
                    )
                    configured_offices = LeaveAuthorityConfig.objects.filter(
                        Q(recommending_authority=profile) | Q(recommending_authority_2=profile)
                    ).exclude(office_location__isnull=True).values_list('office_location_id', flat=True)
                    configured_depts = LeaveAuthorityConfig.objects.filter(
                        Q(recommending_authority=profile) | Q(recommending_authority_2=profile)
                    ).exclude(department__isnull=True).values_list('department_id', flat=True)

                    office_dept_pending = Q(
                        status=LeaveRequest.Status.PENDING,
                        employee__office_location_id__in=list(configured_offices),
                    ) | Q(
                        status=LeaveRequest.Status.PENDING,
                        employee__department_id__in=list(configured_depts),
                    )
                    queryset = queryset.filter(direct_filter | office_dept_pending).distinct()

        status_param = request.query_params.get('status')
        if status_param and status_param != 'all':
            queryset = queryset.filter(status=status_param)

        leave_type_param = request.query_params.get('leave_type')
        if leave_type_param:
            queryset = queryset.filter(leave_type=leave_type_param)

        serializer = LeaveRequestSerializer(queryset[:200], many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        try:
            employee = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            raise ValidationError({'detail': 'Only users with an active employee profile can apply for leave.'})

        serializer = LeaveRequestSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        rec_auth, rec_auth_2, appr_auth = resolve_authorities_for_employee(employee)

        # Allow explicit authority override if passed by admin
        explicit_rec = request.data.get('recommending_authority_id')
        explicit_rec_2 = request.data.get('recommending_authority_2_id')
        explicit_appr = request.data.get('approving_authority_id')
        if explicit_rec:
            try:
                rec_auth = EmployeeProfile.objects.get(pk=explicit_rec)
            except EmployeeProfile.DoesNotExist:
                pass
        if explicit_rec_2:
            try:
                rec_auth_2 = EmployeeProfile.objects.get(pk=explicit_rec_2)
            except EmployeeProfile.DoesNotExist:
                pass
        if explicit_appr:
            try:
                appr_auth = EmployeeProfile.objects.get(pk=explicit_appr)
            except EmployeeProfile.DoesNotExist:
                pass

        leave = serializer.save(
            employee=employee,
            recommending_authority=rec_auth,
            recommending_authority_2=rec_auth_2,
            approving_authority=appr_auth,
            status=LeaveRequest.Status.PENDING,
        )

        # In-app notifications
        date_str = str(leave.start_date) if leave.start_date == leave.end_date else f'{leave.start_date} to {leave.end_date}'
        dur_str = f'({leave.get_half_day_period_display()})' if leave.duration_type == LeaveRequest.DurationType.HALF_DAY else f'({leave.total_days} day{"s" if leave.total_days > 1 else ""})'

        # 1. Notify recommending authorities
        recommenders_to_notify = [r for r in [rec_auth, rec_auth_2] if r and r.user and r.user != request.user]
        if recommenders_to_notify:
            for r_auth in recommenders_to_notify:
                send_notification(
                    recipient=r_auth.user,
                    sender=request.user,
                    title=f'New Leave Request: {employee.full_name}',
                    message=f'{employee.full_name} ({employee.designation}) applied for {leave.get_leave_type_display()} on {date_str} {dur_str}. Reason: {leave.reason}',
                    notification_type='leave_applied',
                    target_url='leave-management',
                )
        else:
            # If no recommending authority or applicant is recommender, notify admins
            admins = User.objects.filter(Q(is_superuser=True) | Q(employee_profile__role=EmployeeProfile.Role.ADMIN)).exclude(pk=request.user.pk)
            for admin_user in admins[:5]:
                send_notification(
                    recipient=admin_user,
                    sender=request.user,
                    title=f'New Leave Request: {employee.full_name}',
                    message=f'{employee.full_name} ({employee.designation}) applied for {leave.get_leave_type_display()} on {date_str} {dur_str}.',
                    notification_type='leave_applied',
                    target_url='leave-management',
                )

        # 2. Confirmation to applicant
        send_notification(
            recipient=request.user,
            sender=None,
            title='Leave Request Submitted',
            message=f'Your request for {leave.get_leave_type_display()} on {date_str} has been submitted for recommendation.',
            notification_type='leave_applied',
            target_url='leave-management',
        )

        return Response(LeaveRequestSerializer(leave, context={'request': request}).data, status=status.HTTP_201_CREATED)


class LeaveRequestDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LeaveRequestSerializer
    queryset = LeaveRequest.objects.all()

    def delete(self, request, *args, **kwargs):
        leave = self.get_object()
        role = user_role(request.user)
        is_admin = role == EmployeeProfile.Role.ADMIN or request.user.is_staff or request.user.is_superuser
        if not is_admin:
            raise PermissionDenied('Only administrators have full control to delete leave records.')

        leave_id = leave.id
        emp_name = leave.employee.full_name
        dates = f"{leave.start_date} to {leave.end_date}"
        status_was = leave.status
        total_days = leave.total_days

        # Delete the leave record permanently (works for approved, recommended, pending, etc.)
        leave.delete()

        return Response({
            'success': True,
            'id': leave_id,
            'message': f'Leave request #{leave_id} for {emp_name} ({dates}, {total_days} day(s), status: {status_was}) deleted successfully by administrator.',
        }, status=status.HTTP_200_OK)


class LeaveRecommendView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        leave = get_object_or_404(LeaveRequest, pk=pk)
        role = user_role(request.user)
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        is_admin = role == EmployeeProfile.Role.ADMIN or request.user.is_staff or request.user.is_superuser
        is_assigned_recommender = bool(
            profile and (
                leave.recommending_authority_id == profile.id
                or (leave.recommending_authority_2_id and leave.recommending_authority_2_id == profile.id)
            )
        )
        if not is_assigned_recommender and profile and leave.employee:
            rec_1, rec_2, _ = resolve_authorities_for_employee(leave.employee)
            if (rec_1 and rec_1.id == profile.id) or (rec_2 and rec_2.id == profile.id):
                is_assigned_recommender = True

        if not (is_admin or is_assigned_recommender):
            raise PermissionDenied('You are not authorized to recommend this leave request.')

        if leave.status != LeaveRequest.Status.PENDING:
            raise ValidationError({'detail': f'Cannot recommend leave with current status: {leave.status}.'})

        remarks = request.data.get('remarks', '').strip()
        leave.status = LeaveRequest.Status.RECOMMENDED
        leave.recommended_by = request.user
        leave.recommended_at = timezone.now()
        leave.recommendation_remarks = remarks
        leave.save()

        date_str = str(leave.start_date) if leave.start_date == leave.end_date else f'{leave.start_date} to {leave.end_date}'
        recommender_name = request.user.get_full_name() or request.user.username

        # 1. Notify Approving Authority
        if leave.approving_authority and leave.approving_authority.user:
            send_notification(
                recipient=leave.approving_authority.user,
                sender=request.user,
                title=f'Leave Recommended: {leave.employee.full_name}',
                message=f'{leave.employee.full_name}\'s leave ({date_str}) has been recommended by {recommender_name}. Awaiting your final approval.{f" Remarks: {remarks}" if remarks else ""}',
                notification_type='leave_recommended',
                target_url='leave-management',
            )

        # 2. Notify Employee
        if leave.employee and leave.employee.user:
            send_notification(
                recipient=leave.employee.user,
                sender=request.user,
                title='Leave Request Recommended',
                message=f'Your leave request ({date_str}) has been recommended by {recommender_name} and forwarded for final approval.',
                notification_type='leave_recommended',
                target_url='leave-management',
            )

        return Response(LeaveRequestSerializer(leave, context={'request': request}).data)


class LeaveApproveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        leave = get_object_or_404(LeaveRequest, pk=pk)
        role = user_role(request.user)
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        is_admin = role == EmployeeProfile.Role.ADMIN or request.user.is_staff or request.user.is_superuser
        is_assigned_approver = bool(profile and leave.approving_authority_id == profile.id)
        if not is_assigned_approver and profile and leave.employee:
            _, _, appr = resolve_authorities_for_employee(leave.employee)
            if appr and appr.id == profile.id:
                is_assigned_approver = True

        if not (is_admin or is_assigned_approver):
            raise PermissionDenied('You are not authorized to approve this leave request.')

        if leave.status not in (LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED):
            raise ValidationError({'detail': f'Cannot approve leave with current status: {leave.status}.'})

        remarks = request.data.get('remarks', '').strip()
        leave.status = LeaveRequest.Status.APPROVED
        leave.approved_by = request.user
        leave.approved_at = timezone.now()
        leave.approval_remarks = remarks
        leave.save()

        date_str = str(leave.start_date) if leave.start_date == leave.end_date else f'{leave.start_date} to {leave.end_date}'
        dur_str = f'{leave.total_days} day(s)' if leave.duration_type == LeaveRequest.DurationType.FULL_DAY else leave.get_half_day_period_display()

        # Notify Employee
        if leave.employee and leave.employee.user:
            send_notification(
                recipient=leave.employee.user,
                sender=request.user,
                title='Leave Request Approved',
                message=f'Your leave request for {date_str} ({dur_str}) has been approved!{f" Note: {remarks}" if remarks else ""}',
                notification_type='leave_approved',
                target_url='leave-management',
            )

        return Response(LeaveRequestSerializer(leave, context={'request': request}).data)


class LeaveRejectView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        leave = get_object_or_404(LeaveRequest, pk=pk)
        role = user_role(request.user)
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        is_admin = role == EmployeeProfile.Role.ADMIN or request.user.is_staff or request.user.is_superuser
        is_assigned_recommender = bool(
            profile and (
                leave.recommending_authority_id == profile.id
                or (leave.recommending_authority_2_id and leave.recommending_authority_2_id == profile.id)
            )
        )
        is_assigned_approver = bool(profile and leave.approving_authority_id == profile.id)
        if profile and leave.employee:
            rec_1, rec_2, appr = resolve_authorities_for_employee(leave.employee)
            if (rec_1 and rec_1.id == profile.id) or (rec_2 and rec_2.id == profile.id):
                is_assigned_recommender = True
            if appr and appr.id == profile.id:
                is_assigned_approver = True

        if not (is_admin or is_assigned_recommender or is_assigned_approver):
            raise PermissionDenied('You are not authorized to reject this leave request.')

        reason = request.data.get('reason', '').strip()
        leave.status = LeaveRequest.Status.REJECTED
        leave.rejected_by = request.user
        leave.rejected_at = timezone.now()
        leave.rejection_reason = reason
        leave.save()

        date_str = str(leave.start_date) if leave.start_date == leave.end_date else f'{leave.start_date} to {leave.end_date}'

        # Notify Employee
        if leave.employee and leave.employee.user:
            send_notification(
                recipient=leave.employee.user,
                sender=request.user,
                title='Leave Request Rejected',
                message=f'Your leave request for {date_str} was not approved.{f" Reason: {reason}" if reason else ""}',
                notification_type='leave_rejected',
                target_url='leave-management',
            )

        return Response(LeaveRequestSerializer(leave, context={'request': request}).data)


class LeaveCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        leave = get_object_or_404(LeaveRequest, pk=pk)
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        is_admin = user_role(request.user) == EmployeeProfile.Role.ADMIN
        is_owner = bool(profile and leave.employee_id == profile.id)

        if not (is_admin or is_owner):
            raise PermissionDenied('You can only cancel your own leave requests.')

        if leave.status not in (LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED):
            raise ValidationError({'detail': 'Only pending or recommended leaves can be cancelled.'})

        leave.status = LeaveRequest.Status.CANCELLED
        leave.save()
        return Response({'success': True, 'id': pk})


class LeaveMatrixView(APIView):
    """
    Continuous Multi-Month Leave Matrix.
    Displays employees as rows and continuous day columns spanning:
    Current Month followed immediately by Next Month.
    Restricted to managers, team leaders, accounts department, and administrators.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not is_leave_manager(request.user):
            raise PermissionDenied('Access to company-wide attendance matrix is restricted to managers, team leaders, accounts department, and administrators.')

        today = date.today()
        try:
            year = int(request.query_params.get('year', today.year))
            month = int(request.query_params.get('month', today.month))
        except (ValueError, TypeError):
            year = today.year
            month = today.month

        # Calculate current month and next month
        current_first_day = date(year, month, 1)
        current_num_days = calendar.monthrange(year, month)[1]
        current_last_day = date(year, month, current_num_days)

        if month == 12:
            next_year = year + 1
            next_month = 1
        else:
            next_year = year
            next_month = month + 1

        next_num_days = calendar.monthrange(next_year, next_month)[1]
        next_last_day = date(next_year, next_month, next_num_days)

        # Build continuous days array
        def build_days(y, m, num_days):
            days_list = []
            for d in range(1, num_days + 1):
                cur_date = date(y, m, d)
                days_list.append({
                    'day': d,
                    'date': cur_date.strftime('%Y-%m-%d'),
                    'weekday': cur_date.strftime('%a'),
                    'is_weekend': cur_date.weekday() in (5, 6),
                    'is_today': cur_date == today,
                })
            return days_list

        current_month_days = build_days(year, month, current_num_days)
        next_month_days = build_days(next_year, next_month, next_num_days)

        # Fetch active employees
        employees_qs = EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ).select_related('user', 'department', 'office_location').order_by('full_name')

        # Filter by department or office if requested
        dept_filter = request.query_params.get('department')
        if dept_filter:
            employees_qs = employees_qs.filter(department_id=dept_filter)

        office_filter = request.query_params.get('office_location')
        if office_filter:
            employees_qs = employees_qs.filter(office_location_id=office_filter)

        # Fetch all overlapping leaves in the 2-month span
        leaves_qs = LeaveRequest.objects.filter(
            start_date__lte=next_last_day,
            end_date__gte=current_first_day,
            status__in=[
                LeaveRequest.Status.APPROVED,
                LeaveRequest.Status.RECOMMENDED,
                LeaveRequest.Status.PENDING,
            ],
        ).select_related('employee', 'recommending_authority', 'approving_authority')

        # Map leaves by employee_id and date string
        leaves_by_employee = {}
        for req in leaves_qs:
            emp_id = req.employee_id
            if emp_id not in leaves_by_employee:
                leaves_by_employee[emp_id] = {}

            # Populate dates covered by this request
            curr = req.start_date
            while curr <= req.end_date:
                date_key = curr.strftime('%Y-%m-%d')
                leaves_by_employee[emp_id][date_key] = {
                    'id': req.id,
                    'start_date': str(req.start_date),
                    'end_date': str(req.end_date),
                    'total_days': float(req.total_days),
                    'employee_name': req.employee.full_name,
                    'leave_type': req.leave_type,
                    'leave_type_label': req.get_leave_type_display(),
                    'duration_type': req.duration_type,
                    'duration_type_label': req.get_duration_type_display(),
                    'half_day_period': req.half_day_period,
                    'half_day_period_label': req.get_half_day_period_display() if req.half_day_period else None,
                    'status': req.status,
                    'status_label': req.get_status_display(),
                    'reason': req.reason,
                    'recommending_authority': req.recommending_authority.full_name if req.recommending_authority else None,
                    'approving_authority': req.approving_authority.full_name if req.approving_authority else None,
                }
                curr += timedelta(days=1)

        # Format employee rows
        employees_data = []
        for emp in employees_qs:
            avatar_url = request.build_absolute_uri(emp.profile_picture.url) if emp.profile_picture else None
            employees_data.append({
                'id': emp.id,
                'employee_id': emp.employee_id,
                'full_name': emp.full_name,
                'username': emp.user.username,
                'designation': emp.designation,
                'department': emp.department.name if emp.department else '',
                'office_location': emp.office_location.name if emp.office_location else '',
                'avatar': avatar_url,
                'leaves': leaves_by_employee.get(emp.id, {}),
            })

        return Response({
            'current_month': {
                'year': year,
                'month': month,
                'month_name': current_first_day.strftime('%B %Y'),
                'num_days': current_num_days,
                'days': current_month_days,
            },
            'next_month': {
                'year': next_year,
                'month': next_month,
                'month_name': date(next_year, next_month, 1).strftime('%B %Y'),
                'num_days': next_num_days,
                'days': next_month_days,
            },
            'employees': employees_data,
        })


class LeaveAuthorityConfigView(APIView):
    """
    Manage Recommending and Approving Authorities.
    GET: Returns current authority configurations and staff list.
    POST: Update / Create an authority configuration (Admin only).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        configs = LeaveAuthorityConfig.objects.select_related(
            'recommending_authority',
            'recommending_authority_2',
            'approving_authority',
            'department',
            'office_location',
        )
        serializer = LeaveAuthorityConfigSerializer(configs, many=True)

        # Also return available staff members who can be chosen as authorities
        authorities = EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ).select_related('department', 'office_location').order_by('full_name')

        auth_options = [
            {
                'id': emp.id,
                'name': emp.full_name,
                'employee_id': emp.employee_id,
                'designation': emp.designation,
                'department': emp.department.name if emp.department else '',
                'office_location': emp.office_location.name if emp.office_location else '',
                'role': emp.role,
            }
            for emp in authorities
        ]

        return Response({
            'configs': serializer.data,
            'available_authorities': auth_options,
        })

    def post(self, request, pk=None):
        if not (user_role(request.user) == EmployeeProfile.Role.ADMIN or request.user.is_staff):
            raise PermissionDenied('Only administrators can configure leave authorities.')

        config_id = pk or request.data.get('id')
        office_location_id = request.data.get('office_location_id')
        is_global = request.data.get('is_global_default')

        # Auto-match existing config for the same office or global default if id not passed
        if not config_id:
            if is_global:
                existing = LeaveAuthorityConfig.objects.filter(is_global_default=True).first()
                if existing:
                    config_id = existing.id
            elif office_location_id:
                existing = LeaveAuthorityConfig.objects.filter(office_location_id=office_location_id).first()
                if existing:
                    config_id = existing.id

        if config_id:
            instance = get_object_or_404(LeaveAuthorityConfig, pk=config_id)
            serializer = LeaveAuthorityConfigSerializer(instance, data=request.data, partial=True)
        else:
            if is_global:
                LeaveAuthorityConfig.objects.filter(is_global_default=True).update(is_global_default=False)
            serializer = LeaveAuthorityConfigSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)
        saved = serializer.save()
        return Response(
            LeaveAuthorityConfigSerializer(saved).data,
            status=status.HTTP_200_OK if config_id else status.HTTP_201_CREATED,
        )

    def delete(self, request, pk=None):
        if not (user_role(request.user) == EmployeeProfile.Role.ADMIN or request.user.is_staff):
            raise PermissionDenied('Only administrators can configure leave authorities.')

        config_id = pk or request.data.get('id') or request.query_params.get('id')
        if not config_id:
            raise ValidationError({'detail': 'Config ID is required for deletion.'})

        instance = get_object_or_404(LeaveAuthorityConfig, pk=config_id)
        instance.delete()
        return Response({'status': 'deleted', 'id': config_id}, status=status.HTTP_200_OK)


class LeaveSummaryView(APIView):
    """
    Summary metrics for dashboard / leave management landing.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = date.today()
        try:
            profile = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            profile = None

        # Today's active leaves
        today_leaves = LeaveRequest.objects.filter(
            start_date__lte=today,
            end_date__gte=today,
            status=LeaveRequest.Status.APPROVED,
        ).select_related('employee', 'employee__department', 'employee__office_location')

        today_on_leave = [
            {
                'id': l.id,
                'employee_name': l.employee.full_name,
                'employee_id': l.employee.employee_id,
                'designation': l.employee.designation,
                'department': l.employee.department.name if l.employee.department else '',
                'office_location': l.employee.office_location.name if l.employee.office_location else '',
                'leave_type': l.get_leave_type_display(),
                'duration': l.get_half_day_period_display() if l.duration_type == LeaveRequest.DurationType.HALF_DAY else 'Full Day',
            }
            for l in today_leaves
        ]

        # Pending counts
        pending_rec_count = LeaveRequest.objects.filter(status=LeaveRequest.Status.PENDING).count()
        pending_appr_count = LeaveRequest.objects.filter(status=LeaveRequest.Status.RECOMMENDED).count()

        # My pending count
        my_pending_actions = 0
        if profile:
            my_pending_actions = LeaveRequest.objects.filter(
                (Q(status=LeaveRequest.Status.PENDING) & (Q(recommending_authority=profile) | Q(recommending_authority_2=profile)))
                | Q(status=LeaveRequest.Status.RECOMMENDED, approving_authority=profile)
            ).count()

        # Monthly approved leaves
        month_start = date(today.year, today.month, 1)
        month_end = date(today.year, today.month, calendar.monthrange(today.year, today.month)[1])
        approved_this_month = LeaveRequest.objects.filter(
            status=LeaveRequest.Status.APPROVED,
            start_date__lte=month_end,
            end_date__gte=month_start,
        ).count()

        # My own summary
        my_stats = {
            'approved_leaves': 0,
            'pending_leaves': 0,
            'days_taken_this_year': 0.0,
        }
        if profile:
            my_leaves = LeaveRequest.objects.filter(employee=profile)
            my_stats['approved_leaves'] = my_leaves.filter(status=LeaveRequest.Status.APPROVED).count()
            my_stats['pending_leaves'] = my_leaves.filter(status__in=[LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED]).count()
            year_leaves = my_leaves.filter(
                status=LeaveRequest.Status.APPROVED,
                start_date__year=today.year,
            )
            my_stats['days_taken_this_year'] = float(sum(l.total_days for l in year_leaves))

        is_mgr = is_leave_manager(request.user)
        if not is_mgr:
            return Response({
                'today_on_leave_count': 0,
                'today_on_leave': [],
                'pending_recommendations_count': 0,
                'pending_approvals_count': 0,
                'my_pending_actions_count': my_pending_actions,
                'approved_this_month': 0,
                'my_stats': my_stats,
                'can_manage_leaves': False,
            })

        return Response({
            'today_on_leave_count': len(today_on_leave),
            'today_on_leave': today_on_leave,
            'pending_recommendations_count': pending_rec_count,
            'pending_approvals_count': pending_appr_count,
            'my_pending_actions_count': my_pending_actions,
            'approved_this_month': approved_this_month,
            'my_stats': my_stats,
            'can_manage_leaves': True,
        })


class LeaveReportView(APIView):
    """
    Generate Monthly Leave & Attendance Report.
    Supports filtering by year, month, office_location_id, department_id, and status.
    Returns JSON summary & list of records, or direct CSV/Excel export if export/format=excel or csv.
    """
    permission_classes = [permissions.IsAuthenticated]

    def perform_content_negotiation(self, request, force=False):
        fmt = (request.query_params.get('format') or '').lower()
        if fmt in ('excel', 'csv'):
            from rest_framework.renderers import BaseRenderer
            class PassthroughRenderer(BaseRenderer):
                media_type = 'text/csv'
                format = fmt
                def render(self, data, accepted_media_type=None, renderer_context=None):
                    return data
            return (PassthroughRenderer(), 'text/csv')
        return super().perform_content_negotiation(request, force=force)

    def get(self, request):
        if not is_leave_manager(request.user):
            raise PermissionDenied('Access to monthly leave reports is restricted to managers, team leaders, accounts department, and administrators.')

        today = date.today()
        try:
            year = int(request.query_params.get('year', today.year))
            month = int(request.query_params.get('month', today.month))
        except (ValueError, TypeError):
            year = today.year
            month = today.month

        first_day = date(year, month, 1)
        num_days = calendar.monthrange(year, month)[1]
        last_day = date(year, month, num_days)
        month_name = first_day.strftime('%B %Y')

        queryset = LeaveRequest.objects.filter(
            start_date__lte=last_day,
            end_date__gte=first_day,
        ).select_related(
            'employee',
            'employee__user',
            'employee__department',
            'employee__office_location',
            'recommending_authority',
            'recommending_authority_2',
            'approving_authority',
            'recommended_by',
            'approved_by',
            'rejected_by',
        ).order_by('start_date', 'employee__full_name')

        office_id = request.query_params.get('office_location_id') or request.query_params.get('office')
        if office_id:
            queryset = queryset.filter(employee__office_location_id=office_id)

        dept_id = request.query_params.get('department_id') or request.query_params.get('department')
        if dept_id:
            queryset = queryset.filter(employee__department_id=dept_id)

        status_param = request.query_params.get('status')
        if status_param and status_param != 'all':
            queryset = queryset.filter(status=status_param)

        records_data = []
        total_days_approved = Decimal('0.0')
        approved_count = 0
        pending_count = 0
        rejected_count = 0
        cancelled_count = 0
        employees_seen = set()

        for idx, item in enumerate(queryset, start=1):
            employees_seen.add(item.employee_id)
            if item.status == LeaveRequest.Status.APPROVED:
                approved_count += 1
                total_days_approved += item.total_days
            elif item.status in (LeaveRequest.Status.PENDING, LeaveRequest.Status.RECOMMENDED):
                pending_count += 1
            elif item.status == LeaveRequest.Status.REJECTED:
                rejected_count += 1
            elif item.status == LeaveRequest.Status.CANCELLED:
                cancelled_count += 1

            rec_name = item.recommending_authority.full_name if item.recommending_authority else ''
            rec2_name = item.recommending_authority_2.full_name if item.recommending_authority_2 else ''
            rec_all = ' & '.join([r for r in [rec_name, rec2_name] if r])

            rec_by_name = ''
            if item.recommended_by:
                rec_by_name = item.recommended_by.get_full_name().strip() or item.recommended_by.username

            appr_name = item.approving_authority.full_name if item.approving_authority else ''
            appr_by_name = ''
            if item.approved_by:
                appr_by_name = item.approved_by.get_full_name().strip() or item.approved_by.username

            rej_by_name = ''
            if item.rejected_by:
                rej_by_name = item.rejected_by.get_full_name().strip() or item.rejected_by.username

            records_data.append({
                'sl_no': idx,
                'id': item.id,
                'employee_id': item.employee.id,
                'employee_code': item.employee.employee_id,
                'employee_name': item.employee.full_name,
                'designation': item.employee.designation or '',
                'department': item.employee.department.name if item.employee.department else '',
                'office_location': item.employee.office_location.name if item.employee.office_location else '',
                'leave_type': item.leave_type,
                'leave_type_label': item.get_leave_type_display(),
                'duration_type': item.duration_type,
                'duration_type_label': item.get_duration_type_display(),
                'half_day_period_label': item.get_half_day_period_display() if item.half_day_period else '',
                'start_date': str(item.start_date),
                'end_date': str(item.end_date),
                'total_days': float(item.total_days),
                'reason': item.reason,
                'status': item.status,
                'status_label': item.get_status_display(),
                'recommending_authorities': rec_all,
                'recommended_by': rec_by_name,
                'recommended_at': item.recommended_at.strftime('%Y-%m-%d %H:%M') if item.recommended_at else '',
                'recommendation_remarks': item.recommendation_remarks,
                'approving_authority': appr_name,
                'approved_by': appr_by_name,
                'approved_at': item.approved_at.strftime('%Y-%m-%d %H:%M') if item.approved_at else '',
                'approval_remarks': item.approval_remarks,
                'rejected_by': rej_by_name,
                'rejected_at': item.rejected_at.strftime('%Y-%m-%d %H:%M') if item.rejected_at else '',
                'rejection_reason': item.rejection_reason,
                'created_at': item.created_at.strftime('%Y-%m-%d %H:%M'),
            })

        summary = {
            'month': month,
            'year': year,
            'month_name': month_name,
            'total_applications': len(records_data),
            'unique_employees_count': len(employees_seen),
            'total_days_approved': float(total_days_approved),
            'approved_count': approved_count,
            'pending_count': pending_count,
            'rejected_count': rejected_count,
            'cancelled_count': cancelled_count,
        }

        export_format = (request.query_params.get('format') or request.query_params.get('export') or '').lower()
        if export_format in ('excel', 'csv'):
            output = StringIO()
            output.write('\ufeff')  # UTF-8 BOM for Microsoft Excel compatibility
            writer = csv.writer(output)

            # Metadata header
            writer.writerow(['PAANIGRAHA CRM - MONTHLY LEAVE & ATTENDANCE REPORT'])
            writer.writerow(['Month & Year:', month_name])
            writer.writerow(['Total Applications:', summary['total_applications'], 'Approved Days:', summary['total_days_approved']])
            writer.writerow(['Approved Leaves:', summary['approved_count'], 'Pending Leaves:', summary['pending_count'], 'Rejected Leaves:', summary['rejected_count']])
            writer.writerow([])

            # Column headers
            headers = [
                'Sl No', 'Employee Name', 'Employee Code', 'Designation', 'Department', 'Office Location',
                'Leave Type', 'Duration', 'Start Date', 'End Date', 'Days', 'Status',
                'Designated Recommender(s)', 'Recommended By', 'Recommended At',
                'Approving Authority', 'Approved By', 'Approved At',
                'Reason', 'Notes / Remarks',
            ]
            writer.writerow(headers)

            for r in records_data:
                duration_str = r['duration_type_label']
                if r['half_day_period_label']:
                    duration_str += f" ({r['half_day_period_label']})"
                notes = r['approval_remarks'] or r['recommendation_remarks'] or r['rejection_reason'] or ''

                writer.writerow([
                    r['sl_no'],
                    r['employee_name'],
                    r['employee_code'],
                    r['designation'],
                    r['department'],
                    r['office_location'],
                    r['leave_type_label'],
                    duration_str,
                    r['start_date'],
                    r['end_date'],
                    r['total_days'],
                    r['status_label'],
                    r['recommending_authorities'],
                    r['recommended_by'],
                    r['recommended_at'],
                    r['approving_authority'],
                    r['approved_by'],
                    r['approved_at'],
                    r['reason'],
                    notes,
                ])

            csv_content = output.getvalue()
            filename = f"Leave_Report_{first_day.strftime('%B_%Y')}.csv"
            response = HttpResponse(csv_content, content_type='text/csv; charset=utf-8')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response

        return Response({
            'period': {
                'year': year,
                'month': month,
                'month_name': month_name,
                'first_day': str(first_day),
                'last_day': str(last_day),
                'num_days': num_days,
            },
            'summary': summary,
            'records': records_data,
        })
