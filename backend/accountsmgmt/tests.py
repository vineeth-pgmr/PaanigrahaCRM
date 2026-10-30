from datetime import date
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from api.models import EmployeeProfile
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
            duration_days=365,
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

        response = self.client.post(
            '/api/sales/',
            self.entry_data,
            format='json',
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['sl_no'], 1)
        self.assertEqual(response.data['plan_name'], 'Annual Plan')
        self.assertEqual(response.data['cre_name'], 'Sales Executive')
        self.assertEqual(response.data['cre_employee_id'], 'CRE-001')
        self.assertEqual(response.data['payment_status'], 'paid')
        self.assertEqual(response.data['amount'], '15000.00')
        self.assertEqual(response.data['plan_expiry_date'], '2027-10-19')
        self.assertEqual(self.client.get('/api/sales/').data[0]['id'], response.data['id'])

    def test_sales_entry_defaults_to_paid_and_rejects_invalid_fields(self):
        self.client.force_authenticate(self.sales_user)
        data = {key: value for key, value in self.entry_data.items() if key != 'payment_status'}
        response = self.client.post('/api/sales/', data, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['payment_status'], SalesEntry.PaymentStatus.PAID)
        self.assertEqual(SalesEntry.objects.get(pk=response.data['id']).amount, Decimal('15000.00'))

        invalid_status = self.client.post(
            '/api/sales/',
            {**self.entry_data, 'payment_status': 'refunded'},
            format='json',
        )
        self.assertEqual(invalid_status.status_code, 400)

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
        created = self.client.post('/api/sales/', self.entry_data, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        delete_plan = self.client.delete(f'/api/sales-plans/{self.plan.pk}/')
        self.assertEqual(delete_plan.status_code, 403)

    def test_administrator_can_create_and_update_plans(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post(
            '/api/sales-plans/',
            {'name': 'Monthly plan', 'amount': '2500.00', 'duration_days': 30},
            format='json',
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data['amount'], '2500.00')
        self.assertEqual(created.data['duration_days'], 30)

        updated = self.client.patch(
            f"/api/sales-plans/{created.data['id']}/",
            {'amount': '3000.00', 'duration_days': 45},
            format='json',
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data['amount'], '3000.00')
        self.assertEqual(updated.data['duration_days'], 45)
        invalid_plan = self.client.post(
            '/api/sales-plans/',
            {'name': 'Invalid duration', 'amount': '100.00', 'duration_days': 0},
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

    def test_sales_manager_cannot_manage_plans(self):
        self.client.force_authenticate(self.sales_user)
        self.assertEqual(self.client.get('/api/sales-plans/').status_code, 200)
        self.assertEqual(
            self.client.post(
                '/api/sales-plans/',
                {'name': 'Unauthorized', 'amount': '10.00', 'duration_days': 1},
                format='json',
            ).status_code,
            403,
        )
