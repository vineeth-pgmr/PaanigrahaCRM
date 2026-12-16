from django.conf import settings
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import EmployeeProfile
from api.views import IsAdministrator, user_role
from .models import SalesEntry, SalesPlan
from .serializers import SalesEntrySerializer, SalesPlanSerializer


class CanManageSales(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        try:
            profile = user.employee_profile
        except EmployeeProfile.DoesNotExist:
            return user.is_staff or user.is_superuser
        dept_name = ''
        if getattr(profile, 'department', None):
            dept_name = (profile.department.name or '').strip().lower()
        return (
            user_role(user) == EmployeeProfile.Role.ADMIN
            or profile.can_manage_sales
            or dept_name == 'accounts'
        )


def filter_sales_for_user(queryset, user):
    if user.is_staff or user.is_superuser:
        return queryset
    try:
        profile = user.employee_profile
        if profile.role == EmployeeProfile.Role.TEAM_LEADER:
            if profile.office_location:
                return queryset.filter(office_location=profile.office_location)
            return queryset.none()
    except EmployeeProfile.DoesNotExist:
        pass
    return queryset


class SalesAssigneeListView(APIView):
    permission_classes = [CanManageSales]

    def get(self, request):
        employees = EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ).exclude(
            Q(role=EmployeeProfile.Role.ADMIN)
            | Q(user__is_staff=True)
            | Q(user__is_superuser=True)
        )
        return Response(list(employees.order_by('full_name').annotate(
            username=F('user__username')
        ).values(
            'id',
            'employee_id',
            'full_name',
            'username',
        )))


class SalesPlanListCreateView(generics.ListCreateAPIView):
    serializer_class = SalesPlanSerializer
    queryset = SalesPlan.objects.all()

    def get_permissions(self):
        if self.request.method == 'GET':
            return [CanManageSales()]
        return [IsAdministrator()]


class SalesPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SalesPlanSerializer
    queryset = SalesPlan.objects.all()

    def get_permissions(self):
        return [IsAdministrator()]

    def delete(self, request, *args, **kwargs):
        plan = self.get_object()
        if plan.sales_entries.exists():
            raise PermissionDenied('This plan is used by sales entries and cannot be deleted.')
        return super().delete(request, *args, **kwargs)


class SalesEntryListCreateView(generics.ListCreateAPIView):
    serializer_class = SalesEntrySerializer
    permission_classes = [CanManageSales]

    def get_queryset(self):
        qs = SalesEntry.objects.filter(deleted_at__isnull=True)
        qs = filter_sales_for_user(qs, self.request.user)
        return qs.select_related(
            'plan',
            'office_location',
            'cre',
            'cre__user',
            'assigned_to',
            'assigned_to__user',
            'created_by',
        )

    def perform_create(self, serializer):
        user = self.request.user
        extra_kwargs = {}
        if user.is_authenticated:
            extra_kwargs['created_by'] = user
        if not (user.is_staff or user.is_superuser):
            try:
                profile = user.employee_profile
                if profile.role == EmployeeProfile.Role.TEAM_LEADER and profile.office_location:
                    extra_kwargs['office_location'] = profile.office_location
            except EmployeeProfile.DoesNotExist:
                pass
        serializer.save(**extra_kwargs)


class DeletedSalesEntryListView(generics.ListAPIView):
    serializer_class = SalesEntrySerializer
    permission_classes = [CanManageSales]

    def get_queryset(self):
        qs = SalesEntry.objects.filter(deleted_at__isnull=False)
        qs = filter_sales_for_user(qs, self.request.user)
        return qs.select_related(
            'plan',
            'office_location',
            'cre',
            'cre__user',
            'assigned_to',
            'assigned_to__user',
            'created_by',
        )


class SalesEntryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SalesEntrySerializer
    permission_classes = [CanManageSales]

    def get_queryset(self):
        qs = SalesEntry.objects.filter(deleted_at__isnull=True)
        qs = filter_sales_for_user(qs, self.request.user)
        return qs.select_related(
            'plan',
            'office_location',
            'cre',
            'cre__user',
            'assigned_to',
            'assigned_to__user',
            'created_by',
        )

    def perform_update(self, serializer):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            try:
                profile = user.employee_profile
                if profile.role == EmployeeProfile.Role.TEAM_LEADER and profile.office_location:
                    serializer.save(office_location=profile.office_location)
                    return
            except EmployeeProfile.DoesNotExist:
                pass
        serializer.save()

    def perform_destroy(self, instance):
        instance.soft_delete()


class RestoreSalesEntryView(APIView):
    permission_classes = [CanManageSales]

    def post(self, request, pk):
        qs = SalesEntry.objects.filter(deleted_at__isnull=False)
        qs = filter_sales_for_user(qs, request.user)
        entry = get_object_or_404(
            qs.select_related(
                'plan',
                'office_location',
                'cre',
                'cre__user',
                'assigned_to',
                'assigned_to__user',
                'created_by',
            ),
            pk=pk,
        )
        entry.deleted_at = None
        entry.save(update_fields=('deleted_at',))
        return Response(SalesEntrySerializer(entry).data)


class PermanentlyDeleteSalesEntryView(APIView):
    permission_classes = [CanManageSales]

    def delete(self, request, pk):
        qs = SalesEntry.objects.filter(deleted_at__isnull=False)
        qs = filter_sales_for_user(qs, request.user)
        entry = get_object_or_404(qs, pk=pk)
        entry.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SendDailySalesSummaryView(APIView):
    """
    Trigger daily sales summary dispatch for Kozhikode & Vatakara offices.
    Accessible by authenticated sales managers or via automated cron key.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        cron_key = request.headers.get('X-Cron-Key') or request.query_params.get('cron_key')
        is_cron_authorized = bool(cron_key and cron_key in [
            getattr(settings, 'DAILY_SUMMARY_CRON_KEY', None),
            settings.SECRET_KEY,
        ])

        if not is_cron_authorized:
            if not request.user.is_authenticated:
                return Response(
                    {'detail': 'Authentication credentials were not provided.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            if not CanManageSales().has_permission(request, self):
                return Response(
                    {'detail': 'You do not have permission to perform this action.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

        target_date_str = request.data.get('date') or request.query_params.get('date')
        preview = request.data.get('preview', False) or request.query_params.get('preview') == 'true'

        from telegram_notifications.services import (
            build_daily_sales_summary_message,
            send_daily_sales_summary,
        )

        if preview:
            msg = build_daily_sales_summary_message(target_date_str)
            return Response({'success': True, 'preview': True, 'message': msg})

        success, error = send_daily_sales_summary(target_date=target_date_str)
        if success:
            return Response({
                'success': True,
                'detail': 'Daily sales summary sent to Telegram successfully.',
            })
        return Response(
            {
                'success': False,
                'detail': error or 'Failed to send daily sales summary to Telegram.',
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
