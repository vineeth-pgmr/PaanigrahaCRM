from django.core.management.base import BaseCommand
from django.conf import settings
from telegram_notifications.services import send_telegram_message


class Command(BaseCommand):
    help = 'Test sending a Telegram notification message using configured bot credentials.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--message',
            type=str,
            default='🔔 <b>Test Notification from CRM</b>\n\nTelegram notification service is working properly!',
            help='Message text to send (supports HTML).',
        )
        parser.add_argument(
            '--chat-id',
            type=str,
            default=None,
            help='Override the destination Telegram chat ID (group or user).',
        )
        parser.add_argument(
            '--token',
            type=str,
            default=None,
            help='Override the Telegram bot token.',
        )

    def handle(self, *args, **options):
        message = options['message']
        chat_id = options['chat_id'] or getattr(settings, 'TELEGRAM_CHAT_ID', '')
        bot_token = options['token'] or getattr(settings, 'TELEGRAM_BOT_TOKEN', '')

        self.stdout.write(self.style.NOTICE("Testing Telegram notification..."))
        self.stdout.write(f"  Bot Token: {'*' * 10 + bot_token[-5:] if bot_token and len(bot_token) > 5 else (bot_token or '(not set)')}")
        self.stdout.write(f"  Chat ID:   {chat_id or '(not set)'}")

        if not bot_token:
            self.stderr.write(self.style.ERROR("Error: TELEGRAM_BOT_TOKEN is not set in environment or settings."))
            return
        if not chat_id:
            self.stderr.write(self.style.ERROR("Error: TELEGRAM_CHAT_ID is not set in environment or settings."))
            return

        success, error = send_telegram_message(
            message=message,
            chat_id=chat_id,
            bot_token=bot_token,
        )

        if success:
            self.stdout.write(self.style.SUCCESS("✓ Successfully sent Telegram message!"))
        else:
            self.stderr.write(self.style.ERROR(f"✗ Failed to send message: {error}"))
