from django.db import models


class TelegramNotificationLog(models.Model):
    class Status(models.TextChoices):
        SUCCESS = 'SUCCESS', 'Success'
        FAILED = 'FAILED', 'Failed'
        SKIPPED = 'SKIPPED', 'Skipped'

    sales_entry = models.ForeignKey(
        'accountsmgmt.SalesEntry',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='telegram_notification_logs',
    )
    chat_id = models.CharField(max_length=100, blank=True)
    message_text = models.TextField()
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.SUCCESS,
    )
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)
        verbose_name = 'Telegram Notification Log'
        verbose_name_plural = 'Telegram Notification Logs'

    def __str__(self):
        return f'{self.status} - {self.created_at.strftime("%Y-%m-%d %H:%M")}'
