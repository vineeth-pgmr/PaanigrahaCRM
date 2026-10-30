from django.urls import path

from .views import (
    SalesAssigneeListView,
    SalesEntryDetailView,
    SalesEntryListCreateView,
    DeletedSalesEntryListView,
    SalesPlanDetailView,
    SalesPlanListCreateView,
    RestoreSalesEntryView,
)

urlpatterns = [
    path('sales-plans/', SalesPlanListCreateView.as_view(), name='sales_plan_list_create'),
    path('sales-plans/<int:pk>/', SalesPlanDetailView.as_view(), name='sales_plan_detail'),
    path('sales/deleted/', DeletedSalesEntryListView.as_view(), name='sales_deleted_list'),
    path('sales/<int:pk>/restore/', RestoreSalesEntryView.as_view(), name='sales_restore'),
    path('sales/', SalesEntryListCreateView.as_view(), name='sales_list_create'),
    path('sales/<int:pk>/', SalesEntryDetailView.as_view(), name='sales_detail'),
    path(
        'sales-assignees/',
        SalesAssigneeListView.as_view(),
        name='sales_assignees',
    ),
]
