from django.db.models import Q
from rest_framework import generics, permissions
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
        return (
            user_role(user) == EmployeeProfile.Role.ADMIN
            or profile.can_manage_sales
        )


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
        return Response(list(employees.order_by('full_name').values(
            'id',
            'employee_id',
            'full_name',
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
    queryset = SalesEntry.objects.select_related('plan', 'cre', 'cre__user')


class SalesEntryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SalesEntrySerializer
    permission_classes = [CanManageSales]
    queryset = SalesEntry.objects.select_related('plan', 'cre', 'cre__user')
