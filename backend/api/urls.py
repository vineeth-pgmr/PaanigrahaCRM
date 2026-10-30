from django.urls import path

from .views import (
    AdminTokenObtainPairView,
    AdminEmployeeManagementEventListView,
    AdminLoginSessionListView,
    CurrentEmployeeView,
    EmployeeLogoutView,
    EmployeeTokenObtainPairView,
    EmployeeListView,
    EmployeeRegistrationView,
    InventoryItemListCreateView,
    InventoryItemDetailView,
    InventoryAssigneeListView,
    ManagedEmployeeDetailView,
    ManagedEmployeeCreateView,
    ManagedEmployeeLoginAccessView,
    ManagedEmployeePasswordResetView,
    ManagedEmployeeRestoreView,
    OrganizationOptionDeleteView,
    OrganizationOptionListCreateView,
    TrackedTokenRefreshView,
)

urlpatterns = [
    path('auth/token/', EmployeeTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path(
        'auth/admin/token/',
        AdminTokenObtainPairView.as_view(),
        name='admin_token_obtain_pair',
    ),
    path('auth/token/refresh/', TrackedTokenRefreshView.as_view(), name='token_refresh'),
    path('auth/logout/', EmployeeLogoutView.as_view(), name='employee_logout'),
    path(
        'admin/login-sessions/',
        AdminLoginSessionListView.as_view(),
        name='admin_login_sessions',
    ),
    path(
        'admin/employee-management-events/',
        AdminEmployeeManagementEventListView.as_view(),
        name='admin_employee_management_events',
    ),
    path('auth/me/', CurrentEmployeeView.as_view(), name='current_employee'),
    path(
        'organization-options/',
        OrganizationOptionListCreateView.as_view(),
        name='organization_option_list_create',
    ),
    path(
        'organization-options/<int:pk>/',
        OrganizationOptionDeleteView.as_view(),
        name='organization_option_delete',
    ),
    path(
        'employees/register/',
        EmployeeRegistrationView.as_view(),
        name='employee_register',
    ),
    path('employees/', EmployeeListView.as_view(), name='employee_list'),
    path(
        'inventory-assignees/',
        InventoryAssigneeListView.as_view(),
        name='inventory_assignee_list',
    ),
    path(
        'inventory-items/',
        InventoryItemListCreateView.as_view(),
        name='inventory_item_list_create',
    ),
    path(
        'inventory-items/<int:pk>/',
        InventoryItemDetailView.as_view(),
        name='inventory_item_detail',
    ),
    path('employees/create/', ManagedEmployeeCreateView.as_view(), name='employee_create'),
    path(
        'employees/<int:pk>/reset-password/',
        ManagedEmployeePasswordResetView.as_view(),
        name='employee_reset_password',
    ),
    path(
        'employees/<int:pk>/restore/',
        ManagedEmployeeRestoreView.as_view(),
        name='employee_restore',
    ),
    path(
        'employees/<int:pk>/login-access/',
        ManagedEmployeeLoginAccessView.as_view(),
        name='employee_login_access',
    ),
    path(
        'employees/<int:pk>/',
        ManagedEmployeeDetailView.as_view(),
        name='employee_detail',
    ),
]
