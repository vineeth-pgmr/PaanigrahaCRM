from django.apps import AppConfig


class TelegramNotificationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'telegram_notifications'
    verbose_name = 'Telegram Notifications'

    def ready(self):
        import telegram_notifications.signals  # noqa: F401
