from django.conf import settings
from django.db import models


class Notification(models.Model):
    class NotificationType(models.TextChoices):
        LEAVE_APPLIED = 'leave_applied', 'Leave Applied'
        LEAVE_RECOMMENDED = 'leave_recommended', 'Leave Recommended'
        LEAVE_APPROVED = 'leave_approved', 'Leave Approved'
        LEAVE_REJECTED = 'leave_rejected', 'Leave Rejected'
        SYSTEM = 'system', 'System'
        INFO = 'info', 'Information'

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='user_notifications',
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sent_user_notifications',
    )
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=50,
        choices=NotificationType.choices,
        default=NotificationType.INFO,
    )
    target_url = models.CharField(max_length=255, blank=True, default='')
    is_read = models.BooleanField(default=False)
    is_cleared = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)
        indexes = [
            models.Index(fields=['recipient', 'is_cleared', 'is_read']),
        ]

    def __str__(self):
        return f'{self.recipient.username} - {self.title}'
