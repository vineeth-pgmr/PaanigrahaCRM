from django.urls import path
from .views import (
    LeaveRequestListCreateView,
    LeaveRequestDetailView,
    LeaveRecommendView,
    LeaveApproveView,
    LeaveRejectView,
    LeaveCancelView,
    LeaveMatrixView,
    LeaveAuthorityConfigView,
    LeaveSummaryView,
    LeaveReportView,
)

urlpatterns = [
    path('leave-requests/', LeaveRequestListCreateView.as_view(), name='leave-request-list-create'),
    path('leave-requests/<int:pk>/', LeaveRequestDetailView.as_view(), name='leave-request-detail'),
    path('leave-requests/<int:pk>/recommend/', LeaveRecommendView.as_view(), name='leave-recommend'),
    path('leave-requests/<int:pk>/approve/', LeaveApproveView.as_view(), name='leave-approve'),
    path('leave-requests/<int:pk>/reject/', LeaveRejectView.as_view(), name='leave-reject'),
    path('leave-requests/<int:pk>/cancel/', LeaveCancelView.as_view(), name='leave-cancel'),
    path('leave-matrix/', LeaveMatrixView.as_view(), name='leave-matrix'),
    path('leave-authorities/', LeaveAuthorityConfigView.as_view(), name='leave-authorities'),
    path('leave-authorities/<int:pk>/', LeaveAuthorityConfigView.as_view(), name='leave-authority-detail'),
    path('leave-summary/', LeaveSummaryView.as_view(), name='leave-summary'),
    path('leave-report/', LeaveReportView.as_view(), name='leave-report'),
]
