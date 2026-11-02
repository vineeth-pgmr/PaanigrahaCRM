import calendar
from datetime import date, datetime, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.db.models import Q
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
    Priority:
    1. Matching office location configuration (e.g. Kozhikode office)
    2. Matching department configuration
    3. Global default configuration
    4. First available configuration or fallback to admin
    """
    rec_auth = None
    appr_auth = None

    # 1. Matching office location configuration
    if employee.office_location:
        loc_config = LeaveAuthorityConfig.objects.filter(office_location=employee.office_location).first()
        if loc_config:
            if loc_config.recommending_authority:
                rec_auth = loc_config.recommending_authority
            if loc_config.approving_authority:
                appr_auth = loc_config.approving_authority

    # 2. Matching department configuration if either authority is still unset
    if (not rec_auth or not appr_auth) and employee.department:
        dept_config = LeaveAuthorityConfig.objects.filter(department=employee.department).first()
        if dept_config:
            if not rec_auth and dept_config.recommending_authority:
                rec_auth = dept_config.recommending_authority
            if not appr_auth and dept_config.approving_authority:
                appr_auth = dept_config.approving_authority

    # 3. Global default configuration if either authority is still unset
    if not rec_auth or not appr_auth:
        default_config = LeaveAuthorityConfig.objects.filter(is_global_default=True).first()
        if default_config:
            if not rec_auth and default_config.recommending_authority:
                rec_auth = default_config.recommending_authority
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
            appr_auth = appr_auth or any_config.approving_authority

    if not rec_auth or not appr_auth:
        admin_profile = EmployeeProfile.objects.filter(
            role=EmployeeProfile.Role.ADMIN,
            user__is_active=True,
            deleted_at__isnull=True,
        ).first()
        rec_auth = rec_auth or admin_profile
        appr_auth = appr_auth or admin_profile

    return rec_auth, appr_auth


def is_leave_manager(user):
    """
    Check if user has management-level access to leave records:
    - Superusers, staff, admins
    - Managers
    - Team leaders
    - Accounts department (department 'Accounts', designation 'Accountant', or sales access)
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
                    queryset = queryset.filter(
                        Q(status=LeaveRequest.Status.PENDING, recommending_authority=profile)
                        | Q(status=LeaveRequest.Status.RECOMMENDED, approving_authority=profile)
                    )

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

        rec_auth, appr_auth = resolve_authorities_for_employee(employee)

        # Allow explicit authority override if passed by admin
        explicit_rec = request.data.get('recommending_authority_id')
        explicit_appr = request.data.get('approving_authority_id')
        if explicit_rec:
            try:
                rec_auth = EmployeeProfile.objects.get(pk=explicit_rec)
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
            approving_authority=appr_auth,
            status=LeaveRequest.Status.PENDING,
        )

        # In-app notifications
        date_str = str(leave.start_date) if leave.start_date == leave.end_date else f'{leave.start_date} to {leave.end_date}'
        dur_str = f'({leave.get_half_day_period_display()})' if leave.duration_type == LeaveRequest.DurationType.HALF_DAY else f'({leave.total_days} day{"s" if leave.total_days > 1 else ""})'

        # 1. Notify recommending authority
        if rec_auth and rec_auth.user and rec_auth.user != request.user:
            send_notification(
                recipient=rec_auth.user,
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
        is_assigned_recommender = bool(profile and leave.recommending_authority_id == profile.id)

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
        is_assigned_recommender = bool(profile and leave.recommending_authority_id == profile.id)
        is_assigned_approver = bool(profile and leave.approving_authority_id == profile.id)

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
                Q(status=LeaveRequest.Status.PENDING, recommending_authority=profile)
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
