from django.core.management.base import BaseCommand
from django.conf import settings
from telegram_notifications.services import (
    build_daily_sales_summary_message,
    send_daily_sales_summary,
    get_current_ist_date,
)


class Command(BaseCommand):
    help = 'Send daily sales summary for Kozhikode & Vatakara offices to the Telegram group (typically run at 7:00 PM IST).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--date',
            type=str,
            default=None,
            help='Target date in YYYY-MM-DD format. Defaults to today in IST.',
        )
        parser.add_argument(
            '--preview',
            action='store_true',
            help='Only generate and print the summary message without sending to Telegram.',
        )
        parser.add_argument(
            '--chat-id',
            type=str,
            default=None,
            help='Override destination Telegram chat ID.',
        )
        parser.add_argument(
            '--token',
            type=str,
            default=None,
            help='Override Telegram bot token.',
        )

    def handle(self, *args, **options):
        target_date_str = options.get('date')
        preview_mode = options.get('preview', False)
        chat_id = options.get('chat_id')
        bot_token = options.get('token')

        if target_date_str:
            from datetime import date
            target_date = date.fromisoformat(target_date_str)
        else:
            target_date = get_current_ist_date()

        self.stdout.write(self.style.NOTICE(f"Generating daily sales summary for date: {target_date} (IST)..."))

        message = build_daily_sales_summary_message(target_date)

        if preview_mode:
            self.stdout.write(self.style.SUCCESS("\n--- PREVIEW OF SUMMARY MESSAGE ---"))
            self.stdout.write(message)
            self.stdout.write(self.style.SUCCESS("--- END PREVIEW ---\n"))
            return

        success, error = send_daily_sales_summary(
            target_date=target_date,
            chat_id=chat_id,
            bot_token=bot_token,
        )

        if success:
            self.stdout.write(self.style.SUCCESS(f"Successfully sent daily sales summary for {target_date} to Telegram!"))
        else:
            self.stderr.write(self.style.ERROR(f"Failed to send daily sales summary to Telegram: {error}"))
            raise SystemExit(1)

