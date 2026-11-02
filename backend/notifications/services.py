import logging
from django.contrib.auth import get_user_model
from .models import Notification

logger = logging.getLogger(__name__)
User = get_user_model()


def send_notification(recipient, title, message, notification_type=Notification.NotificationType.INFO, target_url='', sender=None):
    """
    Helper to send an in-app notification to a user.
    `recipient` can be a User instance or user ID.
    `sender` can be a User instance or user ID or None.
    """
    try:
        recipient_user = recipient if isinstance(recipient, User) else User.objects.get(pk=recipient)
        sender_user = sender if (sender is None or isinstance(sender, User)) else User.objects.filter(pk=sender).first()

        notification = Notification.objects.create(
            recipient=recipient_user,
            sender=sender_user,
            title=title,
            message=message,
            notification_type=notification_type,
            target_url=target_url or '',
        )
        return notification
    except Exception as exc:
        logger.warning('Failed to send notification: %s', exc)
        return None
