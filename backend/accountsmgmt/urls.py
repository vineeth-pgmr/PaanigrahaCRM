from django.urls import path

from .views import (
    SalesAssigneeListView,
    SalesEntryDetailView,
    SalesEntryListCreateView,
    SalesPlanDetailView,
    SalesPlanListCreateView,
)

urlpatterns = [
    path('sales-plans/', SalesPlanListCreateView.as_view(), name='sales_plan_list_create'),
    path('sales-plans/<int:pk>/', SalesPlanDetailView.as_view(), name='sales_plan_detail'),
    path('sales/', SalesEntryListCreateView.as_view(), name='sales_list_create'),
    path('sales/<int:pk>/', SalesEntryDetailView.as_view(), name='sales_detail'),
    path(
        'sales-assignees/',
        SalesAssigneeListView.as_view(),
        name='sales_assignees',
    ),
]
