import io
import json
import urllib.error
from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model

from accountsmgmt.models import SalesEntry, SalesPlan
from api.models import EmployeeProfile, OrganizationOption
from telegram_notifications.models import TelegramNotificationLog
from telegram_notifications.services import (
    build_daily_sales_summary_message,
    dispatch_sales_entry_notification,
    format_sales_entry_message,
    send_daily_sales_summary,
    send_sales_entry_notification,
    send_telegram_message,
)

User = get_user_model()


class TelegramNotificationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='cre_user',
            password='password123',
            first_name='Rahul',
            last_name='Kumar',
        )
        self.cre = EmployeeProfile.objects.create(
            user=self.user,
            employee_id='EMP-005',
            full_name='Rahul Kumar',
            designation='Sales Executive',
            date_of_birth=date(1995, 5, 10),
            phone_number='+919876543210',
        )
        self.location = OrganizationOption.objects.create(
            name='Calicut',
            category=OrganizationOption.Category.OFFICE_LOCATION,
        )
        self.plan = SalesPlan.objects.create(
            name='Premium Plan',
            amount=Decimal('15000.00'),
            duration_months=12,
        )
        self.entry = SalesEntry.objects.create(
            receipt_number='REC-001',
            sale_date=date(2026, 10, 31),
            payor_name='John Doe',
            client_name='Jane Doe',
            mobile_number='+91 98765 00000',
            address='123 Marine Drive',
            office_location=self.location,
            plan=self.plan,
            plan_expiry_date=date(2027, 10, 31),
            amount=Decimal('15000.00'),
            amount_received=Decimal('15000.00'),
            payment_status=SalesEntry.PaymentStatus.PAID,
            payment_method='UPI',
            cre=self.cre,
        )

    def test_format_sales_entry_message(self):
        message = format_sales_entry_message(self.entry)
        self.assertIn('New Sales Entry Created', message)
        self.assertIn('REC-001', message)
        self.assertIn('Jane Doe', message)
        self.assertIn('John Doe', message)
        self.assertIn('Calicut', message)
        self.assertIn('Premium Plan', message)
        self.assertIn('12 month(s)', message)
        self.assertIn('₹15,000.00', message)
        self.assertIn('Paid', message)
        self.assertIn('Rahul Kumar (EMP-005)', message)

    def test_send_telegram_message_missing_credentials(self):
        with patch.dict('os.environ', {'TELEGRAM_BOT_TOKEN': '', 'TELEGRAM_CHAT_ID': ''}), override_settings(TELEGRAM_BOT_TOKEN='', TELEGRAM_CHAT_ID=''):
            success, err = send_telegram_message('Test message')
            self.assertFalse(success)
            self.assertIn('TELEGRAM_BOT_TOKEN is not configured', err)

    @patch('urllib.request.urlopen')
    def test_send_telegram_message_success(self, mock_urlopen):
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({'ok': True, 'result': {}}).encode('utf-8')
        mock_response.__enter__.return_value = mock_response
        mock_urlopen.return_value = mock_response

        success, err = send_telegram_message(
            'Hello group',
            chat_id='-1001234567890',
            bot_token='bot123456:ABC-DEF',
        )
        self.assertTrue(success)
        self.assertEqual(err, '')
        self.assertTrue(mock_urlopen.called)

    @patch('urllib.request.urlopen')
    def test_send_telegram_message_http_error(self, mock_urlopen):
        err_body = json.dumps({'ok': False, 'description': 'Chat not found'}).encode('utf-8')
        mock_urlopen.side_effect = urllib.error.HTTPError(
            url='https://api.telegram.org',
            code=400,
            msg='Bad Request',
            hdrs={},
            fp=io.BytesIO(err_body),
        )

        success, err = send_telegram_message(
            'Hello group',
            chat_id='-1001234567890',
            bot_token='bot123456:ABC-DEF',
        )
        self.assertFalse(success)
        self.assertIn('Chat not found', err)

    def test_notification_skipped_when_credentials_not_set(self):
        with patch.dict('os.environ', {'TELEGRAM_BOT_TOKEN': '', 'TELEGRAM_CHAT_ID': ''}), override_settings(TELEGRAM_BOT_TOKEN='', TELEGRAM_CHAT_ID=''):
            send_sales_entry_notification(self.entry.pk)
            log = TelegramNotificationLog.objects.filter(sales_entry=self.entry).first()
            self.assertIsNotNone(log)
            self.assertEqual(log.status, TelegramNotificationLog.Status.SKIPPED)
            self.assertIn('not configured', log.error_message)

    @override_settings(
        TELEGRAM_BOT_TOKEN='bot123456:ABC',
        TELEGRAM_CHAT_ID='-1001234567890',
        TELEGRAM_NOTIFICATIONS_ENABLED=True,
    )
    @patch('telegram_notifications.services.send_telegram_message')
    def test_notification_logged_on_success(self, mock_send):
        mock_send.return_value = (True, '')
        send_sales_entry_notification(self.entry.pk)

        log = TelegramNotificationLog.objects.filter(sales_entry=self.entry).first()
        self.assertIsNotNone(log)
        self.assertEqual(log.status, TelegramNotificationLog.Status.SUCCESS)
        self.assertEqual(log.error_message, '')

    @override_settings(
        TELEGRAM_BOT_TOKEN='bot123456:ABC',
        TELEGRAM_CHAT_ID='-1001234567890',
        TELEGRAM_NOTIFICATIONS_ENABLED=True,
    )
    @patch('telegram_notifications.services.send_telegram_message')
    def test_notification_logged_on_failure(self, mock_send):
        mock_send.return_value = (False, 'Connection timeout')
        send_sales_entry_notification(self.entry.pk)

        log = TelegramNotificationLog.objects.filter(sales_entry=self.entry).first()
        self.assertIsNotNone(log)
        self.assertEqual(log.status, TelegramNotificationLog.Status.FAILED)
        self.assertEqual(log.error_message, 'Connection timeout')

    @patch('telegram_notifications.signals.dispatch_sales_entry_notification')
    def test_signal_triggers_on_sales_entry_creation(self, mock_dispatch):
        with self.captureOnCommitCallbacks(execute=True):
            entry = SalesEntry.objects.create(
                receipt_number='REC-999',
                sale_date=date(2026, 10, 31),
                plan=self.plan,
                plan_expiry_date=date(2027, 10, 31),
                payor_name='Signal Test',
                client_name='Signal Test Client',
                mobile_number='1234567890',
                amount=Decimal('5000.00'),
                payment_status=SalesEntry.PaymentStatus.PAID,
                cre=self.cre,
            )
        mock_dispatch.assert_called_once_with(entry.pk)

    def test_format_sales_entry_message_with_assigned_to(self):
        assigned_user = User.objects.create_user(
            username='staff_assigned',
            password='password123',
            first_name='Anjali',
            last_name='Nair',
        )
        assigned_employee = EmployeeProfile.objects.create(
            user=assigned_user,
            employee_id='EMP-009',
            full_name='Anjali Nair',
            designation='Support Staff',
            date_of_birth=date(1996, 7, 15),
            phone_number='+919876543219',
        )
        self.entry.assigned_to = assigned_employee
        self.entry.save()

        message = format_sales_entry_message(self.entry)
        self.assertIn('🤝 <b>Assigned To:</b> Anjali Nair (EMP-009)', message)

    def test_build_daily_sales_summary_message(self):
        vatakara_loc = OrganizationOption.objects.create(
            name='VATAKARA',
            category=OrganizationOption.Category.OFFICE_LOCATION,
        )
        kozhikode_loc = OrganizationOption.objects.create(
            name='KOZHIKODE',
            category=OrganizationOption.Category.OFFICE_LOCATION,
        )
        today = date(2026, 11, 1)
        SalesEntry.objects.create(
            receipt_number='REC-KZ-01',
            sale_date=today,
            payor_name='Calicut Payor',
            client_name='Calicut Client',
            mobile_number='9876500001',
            office_location=kozhikode_loc,
            plan=self.plan,
            plan_expiry_date=date(2027, 11, 1),
            amount=Decimal('10000.00'),
            amount_received=Decimal('10000.00'),
            payment_status=SalesEntry.PaymentStatus.PAID,
            cre=self.cre,
        )
        SalesEntry.objects.create(
            receipt_number='REC-VT-01',
            sale_date=today,
            payor_name='Vatakara Payor',
            client_name='Vatakara Client',
            mobile_number='9876500002',
            office_location=vatakara_loc,
            plan=self.plan,
            plan_expiry_date=date(2027, 11, 1),
            amount=Decimal('8000.00'),
            amount_received=Decimal('4000.00'),
            payment_status=SalesEntry.PaymentStatus.PARTIAL,
            cre=self.cre,
        )

        summary = build_daily_sales_summary_message(today)
        self.assertIn('Daily Sales Summary — 01-11-2026 (7:00 PM)', summary)
        self.assertIn('KOZHIKODE OFFICE', summary)
        self.assertIn('VATAKARA OFFICE', summary)
        self.assertIn('Total Sales Value: <b>₹10,000.00</b>', summary)
        self.assertIn('Total Sales Value: <b>₹8,000.00</b>', summary)
        self.assertIn('COMBINED TOTAL', summary)

    @override_settings(
        TELEGRAM_BOT_TOKEN='bot123456:ABC',
        TELEGRAM_CHAT_ID='-1001234567890',
        TELEGRAM_NOTIFICATIONS_ENABLED=True,
    )
    @patch('telegram_notifications.services.send_telegram_message')
    def test_send_daily_sales_summary_service(self, mock_send):
        mock_send.return_value = (True, '')
        success, error = send_daily_sales_summary(target_date=date(2026, 11, 1))
        self.assertTrue(success)
        self.assertEqual(error, '')
        mock_send.assert_called_once()

    def test_send_daily_sales_summary_management_command(self):
        from django.core.management import call_command
        out = io.StringIO()
        call_command('send_daily_sales_summary', '--preview', '--date=2026-11-01', stdout=out)
        output = out.getvalue()
        self.assertIn('KOZHIKODE OFFICE', output)
        self.assertIn('VATAKARA OFFICE', output)

    def test_send_daily_sales_summary_api_endpoint(self):
        from rest_framework.test import APIClient
        client = APIClient()

        # Unauthorized without key or auth
        response = client.post('/api/sales/send-daily-summary/')
        self.assertEqual(response.status_code, 401)

        # Authorized with cron key
        with patch('telegram_notifications.services.send_daily_sales_summary') as mock_send:
            mock_send.return_value = (True, '')
            response = client.post(
                '/api/sales/send-daily-summary/',
                data={'date': '2026-11-01'},
                format='json',
                HTTP_X_CRON_KEY='pgcrm_daily_summary_cron_secret',
            )
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.data.get('success'))

