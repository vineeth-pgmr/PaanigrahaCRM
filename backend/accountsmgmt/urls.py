from django.urls import path

from .views import (
    SalesAssigneeListView,
    SalesEntryDetailView,
    SalesEntryListCreateView,
    DeletedSalesEntryListView,
    PermanentlyDeleteSalesEntryView,
    SalesPlanDetailView,
    SalesPlanListCreateView,
    RestoreSalesEntryView,
    SendDailySalesSummaryView,
)

urlpatterns = [
    path('sales-plans/', SalesPlanListCreateView.as_view(), name='sales_plan_list_create'),
    path('sales-plans/<int:pk>/', SalesPlanDetailView.as_view(), name='sales_plan_detail'),
    path('sales/deleted/', DeletedSalesEntryListView.as_view(), name='sales_deleted_list'),
    path(
        'sales/deleted/<int:pk>/',
        PermanentlyDeleteSalesEntryView.as_view(),
        name='sales_permanent_delete',
    ),
    path('sales/<int:pk>/restore/', RestoreSalesEntryView.as_view(), name='sales_restore'),
    path('sales/send-daily-summary/', SendDailySalesSummaryView.as_view(), name='sales_send_daily_summary'),
    path('sales/', SalesEntryListCreateView.as_view(), name='sales_list_create'),
    path('sales/<int:pk>/', SalesEntryDetailView.as_view(), name='sales_detail'),
    path(
        'sales-assignees/',
        SalesAssigneeListView.as_view(),
        name='sales_assignees',
    ),
]
