from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from api.models import EmployeeProfile, OrganizationOption
from .models import SalesEntry, SalesPlan

User = get_user_model()


class SalesEntryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            username='sales-admin',
            email='sales-admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.plan = SalesPlan.objects.create(
            name='Annual Plan',
            amount=Decimal('15000.00'),
            duration_months=12,
        )
        self.office_location = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Kozhikode',
        )
        self.cre_user = User.objects.create_user(
            username='sales-cre',
            password='Correct-Horse-Battery-27!',
        )
        self.cre = EmployeeProfile.objects.create(
            user=self.cre_user,
            employee_id='CRE-001',
            full_name='Sales Executive',
            designation='Client Relationship Executive',
            role=EmployeeProfile.Role.EMPLOYEE,
            date_of_birth=date(1995, 1, 1),
            phone_number='5551234567',
        )
        self.sales_user = User.objects.create_user(
            username='sales-manager',
            password='Correct-Horse-Battery-27!',
        )
        self.sales_profile = EmployeeProfile.objects.create(
            user=self.sales_user,
            employee_id='MGR-SALES-001',
            full_name='Sales Manager',
            designation='Manager',
            role=EmployeeProfile.Role.MANAGER,
            can_manage_sales=True,
            date_of_birth=date(1990, 1, 1),
            phone_number='5557654321',
        )
        self.entry_data = {
            'date': '2026-10-19',
            'receipt_number': 'RCPT-001',
            'payor_name': 'Alex Payor',
            'client_name': 'Jordan Client',
            'mobile_number': '9876543210',
            'office_location_id': self.office_location.pk,
            'plan_id': self.plan.pk,
            'cre_id': self.cre.pk,
            'payment_status': 'paid',
        }

    def test_sales_access_requires_sales_permission(self):
        self.assertEqual(self.client.get('/api/sales/').status_code, 401)
        self.client.force_authenticate(self.cre_user)
        self.assertEqual(self.client.get('/api/sales/').status_code, 403)
        self.assertEqual(self.client.get('/api/sales-assignees/').status_code, 403)

    def test_sales_manager_can_create_and_list_entry(self):
        self.client.force_authenticate(self.sales_user)
        employees = self.client.get('/api/sales-assignees/')
        self.assertEqual(employees.status_code, 200)
        self.assertEqual(
            {item['id'] for item in employees.data},
            {self.cre.pk, self.sales_profile.pk},
        )
        self.assertEqual(
            {item['username'] for item in employees.data},
            {self.cre_user.username, self.sales_user.username},
        )

        response = self.client.post(
            '/api/sales/',
            self.entry_data,
            format='json',
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['sl_no'], 1)
        self.assertEqual(response.data['plan_name'], 'Annual Plan')
        self.assertEqual(response.data['mobile_number'], '9876543210')
        self.assertEqual(response.data['office_location'], 'Kozhikode')
        self.assertEqual(response.data['office_location_id'], self.office_location.pk)
        self.assertEqual(response.data['cre_name'], 'Sales Executive')
        self.assertEqual(response.data['cre_employee_id'], 'CRE-001')
        self.assertEqual(response.data['cre_username'], self.cre_user.username)
        self.assertEqual(response.data['payment_status'], 'paid')
        self.assertEqual(response.data['amount'], '15000.00')
        self.assertEqual(response.data['amount_received'], '15000.00')
        self.assertEqual(response.data['refund_amount'], '0.00')
        self.assertEqual(response.data['plan_expiry_date'], '2027-10-19')
        self.assertEqual(self.client.get('/api/sales/').data[0]['id'], response.data['id'])

    def test_deleted_sales_entries_are_separate_and_can_be_restored(self):
        self.client.force_authenticate(self.sales_user)
        created = self.client.post('/api/sales/', self.entry_data, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        entry_id = created.data['id']

        deleted = self.client.delete(f'/api/sales/{entry_id}/')
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(self.client.get('/api/sales/').data, [])

        deleted_entries = self.client.get('/api/sales/deleted/')
        self.assertEqual(deleted_entries.status_code, 200)
        self.assertEqual(len(deleted_entries.data), 1)
        self.assertIsNotNone(deleted_entries.data[0]['deleted_at'])
        self.assertEqual(deleted_entries.data[0]['id'], entry_id)

        restored = self.client.post(f'/api/sales/{entry_id}/restore/')
        self.assertEqual(restored.status_code, 200, restored.data)
        self.assertIsNone(restored.data['deleted_at'])
        self.assertEqual([entry['id'] for entry in self.client.get('/api/sales/').data], [entry_id])
        self.assertEqual(self.client.get('/api/sales/deleted/').data, [])

    def test_permanently_deleting_sales_entry_requires_it_to_be_soft_deleted(self):
        self.client.force_authenticate(self.sales_user)
        created = self.client.post('/api/sales/', self.entry_data, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        entry_id = created.data['id']

        active_delete = self.client.delete(f'/api/sales/deleted/{entry_id}/')
        self.assertEqual(active_delete.status_code, 404)
        self.assertTrue(SalesEntry.objects.filter(pk=entry_id, deleted_at__isnull=True).exists())

        soft_delete = self.client.delete(f'/api/sales/{entry_id}/')
        self.assertEqual(soft_delete.status_code, 204)
        permanent_delete = self.client.delete(f'/api/sales/deleted/{entry_id}/')

        self.assertEqual(permanent_delete.status_code, 204)
        self.assertFalse(SalesEntry.objects.filter(pk=entry_id).exists())
        self.assertEqual(self.client.get('/api/sales/deleted/').data, [])

    def test_sales_entry_defaults_to_paid_and_rejects_invalid_fields(self):
        self.client.force_authenticate(self.sales_user)
        data = {key: value for key, value in self.entry_data.items() if key != 'payment_status'}
        response = self.client.post('/api/sales/', data, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['payment_status'], SalesEntry.PaymentStatus.PAID)
        self.assertEqual(SalesEntry.objects.get(pk=response.data['id']).amount, Decimal('15000.00'))

        unpaid = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'receipt_number': 'RCPT-UNPAID', 'payment_status': 'unpaid'},
            format='json',
        )
        self.assertEqual(unpaid.status_code, 201, unpaid.data)
        self.assertEqual(unpaid.data['amount_received'], '0.00')

        invalid_status = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'payment_status': 'refunded'},
            format='json',
        )
        self.assertEqual(invalid_status.status_code, 400)

    def test_partial_and_refund_amounts_are_validated_and_recorded(self):
        self.client.force_authenticate(self.sales_user)
        partial = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'receipt_number': 'RCPT-PARTIAL',
                'payment_status': 'partial',
                'amount_received': '5000.00',
            },
            format='json',
        )
        self.assertEqual(partial.status_code, 201, partial.data)
        self.assertEqual(partial.data['amount_received'], '5000.00')
        self.assertEqual(partial.data['refund_amount'], '0.00')

        invalid_partial = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'receipt_number': 'RCPT-BAD-PARTIAL',
                'payment_status': 'partial',
                'amount_received': '15000.00',
            },
            format='json',
        )
        self.assertEqual(invalid_partial.status_code, 400)

        refund = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'receipt_number': 'RCPT-REFUND',
                'payment_status': 'refund',
                'amount_received': '15000.00',
                'refund_amount': '4000.00',
            },
            format='json',
        )
        self.assertEqual(refund.status_code, 201, refund.data)
        self.assertEqual(refund.data['amount_received'], '15000.00')
        self.assertEqual(refund.data['refund_amount'], '4000.00')

        invalid_refund = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'receipt_number': 'RCPT-BAD-REFUND',
                'payment_status': 'refund',
                'amount_received': '2000.00',
                'refund_amount': '3000.00',
            },
            format='json',
        )
        self.assertEqual(invalid_refund.status_code, 400)

    def test_plan_and_cre_must_be_valid(self):
        self.client.force_authenticate(self.admin)
        invalid_plan = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'plan_id': 99999},
            format='json',
        )
        self.assertEqual(invalid_plan.status_code, 400)
        invalid_cre = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'cre_id': 99999},
            format='json',
        )
        self.assertEqual(invalid_cre.status_code, 400)
        invalid_location = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'office_location_id': 99999},
            format='json',
        )
        self.assertEqual(invalid_location.status_code, 400)
        missing_mobile = self.client.post(
            '/api/sales/',
            {key: value for key, value in self.entry_data.items() if key != 'mobile_number'},
            format='json',
        )
        self.assertEqual(missing_mobile.status_code, 400)
        missing_office_location = self.client.post(
            '/api/sales/',
            {key: value for key, value in self.entry_data.items() if key != 'office_location_id'},
            format='json',
        )
        self.assertEqual(missing_office_location.status_code, 400)
        created = self.client.post('/api/sales/', self.entry_data, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        delete_plan = self.client.delete(f'/api/sales-plans/{self.plan.pk}/')
        self.assertEqual(delete_plan.status_code, 403)

    def test_administrator_can_create_and_update_plans(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post(
            '/api/sales-plans/',
            {'name': 'Monthly plan', 'amount': '2500.00', 'duration_months': 1},
            format='json',
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data['amount'], '2500.00')
        self.assertEqual(created.data['duration_months'], 1)

        updated = self.client.patch(
            f"/api/sales-plans/{created.data['id']}/",
            {'amount': '3000.00', 'duration_months': 2},
            format='json',
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data['amount'], '3000.00')
        self.assertEqual(updated.data['duration_months'], 2)
        invalid_plan = self.client.post(
            '/api/sales-plans/',
            {'name': 'Invalid duration', 'amount': '100.00', 'duration_months': 0},
            format='json',
        )
        self.assertEqual(invalid_plan.status_code, 400)

    def test_sales_entry_values_are_derived_from_plan(self):
        self.client.force_authenticate(self.sales_user)
        response = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'amount': '1.00',
                'plan_expiry_date': '2026-10-20',
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['amount'], '15000.00')
        self.assertEqual(response.data['plan_expiry_date'], '2027-10-19')

    def test_plan_expiry_clamps_to_last_day_of_shorter_month(self):
        self.client.force_authenticate(self.sales_user)
        monthly_plan = SalesPlan.objects.create(
            name='Monthly plan',
            amount=Decimal('100.00'),
            duration_months=1,
        )
        response = self.client.post(
            '/api/sales/',
            {
                **self.entry_data,
                'date': '2026-01-31',
                'receipt_number': 'RCPT-MONTH-END',
                'plan_id': monthly_plan.pk,
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['plan_expiry_date'], '2026-02-28')

    def test_sales_manager_cannot_manage_plans(self):
        self.client.force_authenticate(self.sales_user)
        self.assertEqual(self.client.get('/api/sales-plans/').status_code, 200)
        self.assertEqual(
            self.client.post(
                '/api/sales-plans/',
                {'name': 'Unauthorized', 'amount': '10.00', 'duration_months': 1},
                format='json',
            ).status_code,
            403,
        )

    def test_sales_entry_created_by_and_created_at_logged_in_admin(self):
        from django.contrib.admin.sites import AdminSite
        from accountsmgmt.admin import SalesEntryAdmin
        from unittest.mock import MagicMock

        # 1. Test via API creation
        self.client.force_authenticate(self.sales_user)
        response = self.client.post('/api/sales/', self.entry_data, format='json')
        self.assertEqual(response.status_code, 201)

        entry = SalesEntry.objects.get(pk=response.data['id'])
        self.assertEqual(entry.created_by, self.sales_user)
        self.assertIsNotNone(entry.created_at)

        # 2. Test SalesEntryAdmin displays
        admin_instance = SalesEntryAdmin(SalesEntry, AdminSite())
        created_by_text = admin_instance.created_by_display(entry)
        self.assertIn('sales-manager', created_by_text)

        created_at_text = admin_instance.created_at_display(entry)
        self.assertNotEqual(created_at_text, '—')
        self.assertRegex(created_at_text, r'\d{2}-\d{2}-\d{4} \d{2}:\d{2} [AP]M')

        # 3. Test admin save_model auto-assigns created_by if missing
        new_entry = SalesEntry(
            receipt_number='RCPT-ADMIN-01',
            sale_date=date(2026, 11, 1),
            payor_name='Admin Payor',
            client_name='Admin Client',
            mobile_number='9876543210',
            office_location=self.office_location,
            plan=self.plan,
            plan_expiry_date=date(2027, 11, 1),
            amount=Decimal('15000.00'),
            amount_received=Decimal('15000.00'),
            cre=self.cre,
        )
        fake_request = MagicMock()
        fake_request.user = self.admin
        admin_instance.save_model(fake_request, new_entry, form=None, change=False)
        self.assertEqual(new_entry.created_by, self.admin)

