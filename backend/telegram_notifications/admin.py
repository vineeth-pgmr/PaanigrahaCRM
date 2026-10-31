from django.contrib import admin
from .models import TelegramNotificationLog


@admin.register(TelegramNotificationLog)
class TelegramNotificationLogAdmin(admin.ModelAdmin):
    list_display = ('created_at', 'status', 'sales_entry', 'chat_id')
    list_filter = ('status', 'created_at')
    search_fields = (
        'chat_id',
        'message_text',
        'error_message',
        'sales_entry__receipt_number',
        'sales_entry__client_name',
    )
    readonly_fields = (
        'created_at',
        'sales_entry',
        'chat_id',
        'message_text',
        'status',
        'error_message',
    )

    def has_add_permission(self, request):
        return False
