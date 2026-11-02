from django.contrib import admin
from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'recipient', 'sender', 'title', 'notification_type', 'is_read', 'is_cleared', 'created_at')
    list_filter = ('notification_type', 'is_read', 'is_cleared', 'created_at')
    search_fields = ('recipient__username', 'recipient__first_name', 'recipient__last_name', 'title', 'message')
    readonly_fields = ('created_at',)
