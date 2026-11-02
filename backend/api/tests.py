from datetime import date, timedelta
from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from .models import (
    EmployeeManagementEvent,
    EmployeeProfile,
    InventoryItem,
    LoginSession,
    OrganizationOption,
)

User = get_user_model()


class HealthCheckTests(TestCase):
    def test_health_check_reports_database_availability(self):
        response = self.client.get('/health/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok'})


class EmployeeApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        media_directory = TemporaryDirectory()
        self.addCleanup(media_directory.cleanup)
        media_settings = override_settings(MEDIA_ROOT=media_directory.name)
        media_settings.enable()
        self.addCleanup(media_settings.disable)
        self.office_location = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Head Office',
        )
        self.department = OrganizationOption.objects.create(
            category=OrganizationOption.Category.DEPARTMENT,
            name='People',
        )
        self.registration_data = {
            'employee_id': 'EMP-TEST-001',
            'username': 'jordan',
            'full_name': 'Jordan Lee',
            'designation': 'People Specialist',
            'office_location_id': str(self.office_location.pk),
            'department_id': str(self.department.pk),
            'role': 'employee',
            'date_of_birth': '1995-06-12',
            'password': 'Correct-Horse-Battery-27!',
            'confirm_password': 'Correct-Horse-Battery-27!',
            'phone_number': '+1 (555) 555-1212',
            'office_phone': '+1 (555) 555-3434',
            'personal_email': 'jordan.personal@example.com',
            'date_of_joining': '2020-02-03',
            'basic_salary': '65000.50',
        }

    def test_registration_creates_employee_and_returns_jwt_tokens(self):
        response = self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['employee']['full_name'], 'Jordan Lee')
        self.assertEqual(response.data['employee']['employee_id'], 'EMP-TEST-001')
        self.assertEqual(response.data['employee']['designation'], 'People Specialist')
        self.assertEqual(response.data['employee']['role'], 'employee')
        self.assertEqual(response.data['employee']['office_location'], 'Head Office')
        self.assertEqual(response.data['employee']['department'], 'People')
        today = date.today()
        expected_age = today.year - 1995 - ((today.month, today.day) < (6, 12))
        self.assertEqual(response.data['employee']['age'], expected_age)
        self.assertEqual(response.data['employee']['office_phone'], '+1 (555) 555-3434')
        self.assertEqual(
            response.data['employee']['personal_email'],
            'jordan.personal@example.com',
        )
        self.assertEqual(response.data['employee']['date_of_joining'], '2020-02-03')
        self.assertIsNone(response.data['employee']['date_of_leaving'])
        self.assertEqual(response.data['employee']['basic_salary'], '65000.50')
        user = User.objects.get(username='jordan')
        self.assertTrue(user.check_password(self.registration_data['password']))
        self.assertEqual(user.employee_profile.phone_number, '+1 (555) 555-1212')
        self.assertEqual(
            user.employee_profile.personal_email,
            'jordan.personal@example.com',
        )
        self.assertEqual(user.employee_profile.office_phone, '+1 (555) 555-3434')

    def test_registration_accepts_an_uploaded_image(self):
        image_bytes = BytesIO()
        Image.new('RGB', (2, 2), color='blue').save(image_bytes, format='PNG')
        image = SimpleUploadedFile(
            'portrait.png',
            image_bytes.getvalue(),
            content_type='image/png',
        )

        response = self.client.post(
            '/api/employees/register/',
            {**self.registration_data, 'profile_picture': image},
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        profile = EmployeeProfile.objects.get(user__username='jordan')
        self.assertTrue(profile.profile_picture.name.endswith('.png'))

    def test_organization_options_are_authenticated_and_admin_managed(self):
        self.assertEqual(
            self.client.get('/api/organization-options/').status_code,
            401,
        )
        self.client.force_authenticate(
            User.objects.create_user(username='employee', password='secret')
        )
        options_response = self.client.get('/api/organization-options/')
        self.assertEqual(options_response.status_code, 200)
        self.assertEqual(
            options_response.data['office_locations'][0]['name'],
            'Head Office',
        )
        self.assertEqual(self.client.post(
            '/api/organization-options/',
            {'category': 'department', 'name': 'Engineering'},
            format='json',
        ).status_code, 403)

        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        create_response = self.client.post(
            '/api/organization-options/',
            {'category': 'department', 'name': 'Engineering'},
            format='json',
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)
        duplicate_response = self.client.post(
            '/api/organization-options/',
            {'category': 'department', 'name': ' engineering '},
            format='json',
        )
        self.assertEqual(duplicate_response.status_code, 400)

    def test_organization_option_cannot_be_deleted_while_assigned(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        response = self.client.delete(
            f'/api/organization-options/{self.office_location.pk}/'
        )
        self.assertEqual(response.status_code, 403)
        self.assertTrue(
            OrganizationOption.objects.filter(pk=self.office_location.pk).exists()
        )

    def test_employee_creation_rejects_options_from_the_wrong_category(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'username': 'wrong-category-option',
                'department_id': self.office_location.pk,
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('department_id', response.data)
        self.assertFalse(User.objects.filter(username='wrong-category-option').exists())

    def test_employee_creation_rejects_invalid_employment_dates_and_salary(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        invalid_employment_dates = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-INVALID-DATES',
                'username': 'invalid-dates',
                'date_of_joining': '2022-05-01',
                'date_of_leaving': '2021-05-01',
            },
            format='multipart',
        )
        self.assertEqual(invalid_employment_dates.status_code, 400)
        self.assertIn('date_of_leaving', invalid_employment_dates.data)
        self.assertFalse(User.objects.filter(username='invalid-dates').exists())

        invalid_salary = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-INVALID-SALARY',
                'username': 'invalid-salary',
                'basic_salary': '-1.00',
            },
            format='multipart',
        )
        self.assertEqual(invalid_salary.status_code, 400)
        self.assertIn('basic_salary', invalid_salary.data)
        self.assertFalse(User.objects.filter(username='invalid-salary').exists())

    def test_registration_rejects_mismatched_passwords(self):
        response = self.client.post(
            '/api/employees/register/',
            {**self.registration_data, 'confirm_password': 'not-the-password'},
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('confirm_password', response.data)
        self.assertFalse(User.objects.filter(username='jordan').exists())

    def test_registration_rejects_future_date_of_birth(self):
        response = self.client.post(
            '/api/employees/register/',
            {
                **self.registration_data,
                'date_of_birth': (date.today() + timedelta(days=1)).isoformat(),
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('date_of_birth', response.data)

    def test_public_registration_cannot_create_privileged_roles(self):
        response = self.client.post(
            '/api/employees/register/',
            {**self.registration_data, 'role': 'admin'},
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('role', response.data)
        self.assertFalse(User.objects.filter(username='jordan').exists())

        response = self.client.post(
            '/api/employees/register/',
            {
                **self.registration_data,
                'can_manage_employee_directory': 'true',
                'can_manage_inventory': 'true',
                'can_manage_sales': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('can_manage_employee_directory', response.data)
        self.assertFalse(User.objects.filter(username='jordan').exists())

        response = self.client.post(
            '/api/employees/register/',
            {
                **self.registration_data,
                'can_manage_inventory': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('can_manage_inventory', response.data)
        self.assertFalse(User.objects.filter(username='jordan').exists())

        response = self.client.post(
            '/api/employees/register/',
            {
                **self.registration_data,
                'can_manage_sales': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('can_manage_sales', response.data)
        self.assertFalse(User.objects.filter(username='jordan').exists())

    def test_employee_directory_is_admin_only(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        anonymous_response = self.client.get('/api/employees/')
        token_response = self.client.post(
            '/api/auth/token/',
            {
                'username': self.registration_data['username'],
                'password': self.registration_data['password'],
            },
            format='json',
        )

        self.assertEqual(anonymous_response.status_code, 401)
        self.assertEqual(token_response.status_code, 200, token_response.data)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token_response.data['access']}"
        )
        employee_response = self.client.get('/api/employees/')
        self.assertEqual(employee_response.status_code, 403)

        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        admin_response = self.client.get('/api/employees/')

        self.assertEqual(admin_response.status_code, 200)
        self.assertEqual(admin_response.data[0]['username'], 'jordan')

    def test_employee_cannot_use_admin_login(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )

        response = self.client.post(
            '/api/auth/admin/token/',
            {
                'username': 'jordan',
                'password': self.registration_data['password'],
            },
            format='json',
        )

        self.assertEqual(response.status_code, 401)

    def test_superuser_can_use_separate_admin_login_and_get_admin_profile(self):
        User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )

        token_response = self.client.post(
            '/api/auth/admin/token/',
            {'username': 'root-admin', 'password': 'Correct-Horse-Battery-27!'},
            format='json',
        )

        self.assertEqual(token_response.status_code, 200, token_response.data)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token_response.data['access']}"
        )
        profile_response = self.client.get('/api/auth/me/')

        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.data['role'], 'admin')
        self.assertEqual(len(profile_response.data['can_create_roles']), 4)

    def test_admin_can_filter_login_sessions_and_record_employee_logout(self):
        employee_user = User.objects.create_user(
            username='session-employee',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=employee_user,
            employee_id='EMP-SESSION-001',
            full_name='Session Employee',
            designation='Associate',
            role=EmployeeProfile.Role.EMPLOYEE,
            date_of_birth=date(1995, 6, 12),
            phone_number='5551234567',
        )
        login_response = self.client.post(
            '/api/auth/token/',
            {
                'username': 'session-employee',
                'password': 'Correct-Horse-Battery-27!',
            },
            format='json',
        )
        self.assertEqual(login_response.status_code, 200, login_response.data)
        login_session = LoginSession.objects.get(user=employee_user)
        self.assertIsNone(login_session.logout_at)

        employee_client = APIClient()
        employee_client.force_authenticate(employee_user)
        self.assertEqual(
            employee_client.get('/api/admin/login-sessions/').status_code,
            403,
        )
        self.assertEqual(
            self.client.get('/api/admin/login-sessions/').status_code,
            401,
        )

        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        today = timezone.localdate().isoformat()
        history_response = self.client.get(
            f'/api/admin/login-sessions/?from_date={today}&to_date={today}'
        )
        self.assertEqual(history_response.status_code, 200, history_response.data)
        self.assertEqual(len(history_response.data), 1)
        self.assertEqual(history_response.data[0]['employee_name'], 'Session Employee')
        self.assertEqual(history_response.data[0]['employee_id'], 'EMP-SESSION-001')
        self.assertTrue(history_response.data[0]['is_active'])
        self.assertIsNone(history_response.data[0]['logout_at'])
        self.assertEqual(
            self.client.get('/api/admin/login-sessions/?from_date=not-a-date').status_code,
            400,
        )
        self.assertEqual(
            self.client.get(
                '/api/admin/login-sessions/?from_date=2026-10-18&to_date=2026-10-17'
            ).status_code,
            400,
        )

        self.client.force_authenticate(user=employee_user)
        logout_response = self.client.post(
            '/api/auth/logout/',
            {'refresh': login_response.data['refresh']},
            format='json',
        )
        self.assertEqual(logout_response.status_code, 204, logout_response.data)
        refresh_after_logout = self.client.post(
            '/api/auth/token/refresh/',
            {'refresh': login_response.data['refresh']},
            format='json',
        )
        self.assertEqual(refresh_after_logout.status_code, 401)
        login_session.refresh_from_db()
        self.assertIsNotNone(login_session.logout_at)

        self.client.force_authenticate(admin)
        ended_history = self.client.get('/api/admin/login-sessions/')
        self.assertFalse(ended_history.data[0]['is_active'])
        self.assertIsNotNone(ended_history.data[0]['logout_at'])

    def test_valid_refresh_token_returns_a_new_access_token(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        login_response = self.client.post(
            '/api/auth/token/',
            {
                'username': self.registration_data['username'],
                'password': self.registration_data['password'],
            },
            format='json',
        )

        refresh_response = self.client.post(
            '/api/auth/token/refresh/',
            {'refresh': login_response.data['refresh']},
            format='json',
        )

        self.assertEqual(refresh_response.status_code, 200, refresh_response.data)
        self.assertIn('access', refresh_response.data)

    def test_admin_cannot_use_regular_employee_login(self):
        User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )

        response = self.client.post(
            '/api/auth/token/',
            {'username': 'root-admin', 'password': 'Correct-Horse-Battery-27!'},
            format='json',
        )

        self.assertEqual(response.status_code, 401)

    def test_admin_can_create_all_roles(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)

        for role in ('employee', 'team_leader', 'manager', 'admin'):
            with self.subTest(role=role):
                response = self.client.post(
                    '/api/employees/create/',
                    {
                        **self.registration_data,
                        'employee_id': f'EMP-{role.upper()}',
                        'username': f'user-{role}',
                        'role': role,
                    },
                    format='multipart',
                )
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(response.data['role'], role)

        self.assertTrue(User.objects.get(username='user-admin').is_staff)

    def test_admin_can_create_and_read_employee_additional_details(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        additional_details = {
            'additional_contact_number': '+91 98765 43210',
            'additional_contact_relation': 'Mother',
            'basic_qualification': 'sslc',
            'qualification_details': 'SSLC, 2013\nBoard of Public Examinations',
            'address': '12 Test Street\nKozhikode',
            'aadhaar_number': '123456789012',
            'bank_name': 'Example Bank',
            'account_number': '001234567890',
            'ifsc_code': 'exmp0123456',
        }

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                **additional_details,
                'employee_id': 'EMP-ADDITIONAL-001',
                'username': 'additional-details',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        for field, value in additional_details.items():
            expected_value = value.upper() if field == 'ifsc_code' else value
            self.assertEqual(response.data[field], expected_value)
        profile = EmployeeProfile.objects.get(employee_id='EMP-ADDITIONAL-001')
        self.assertEqual(profile.address, '12 Test Street\nKozhikode')
        self.assertEqual(profile.aadhaar_number, '123456789012')
        self.assertEqual(profile.ifsc_code, 'EXMP0123456')

    def test_sensitive_employee_details_are_not_returned_to_non_admins(self):
        manager = User.objects.create_user(
            username='manager',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=manager,
            employee_id='MGR-001',
            full_name='Morgan Manager',
            designation='Operations Manager',
            role=EmployeeProfile.Role.MANAGER,
            date_of_birth=date(1990, 1, 1),
            phone_number='5551234567',
        )
        self.client.force_authenticate(manager)

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-PRIVATE-001',
                'username': 'private-details',
                'aadhaar_number': '123456789012',
                'bank_name': 'Example Bank',
                'account_number': '001234567890',
                'ifsc_code': 'EXMP0123456',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        protected_fields = {
            'aadhaar_number',
            'bank_name',
            'account_number',
            'ifsc_code',
        }
        self.assertTrue(protected_fields.isdisjoint(response.data))
        employee = User.objects.get(username='private-details')
        self.client.force_authenticate(employee)
        profile_response = self.client.get('/api/auth/me/')
        self.assertEqual(profile_response.status_code, 200)
        self.assertTrue(protected_fields.isdisjoint(profile_response.data))

        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        admin_response = self.client.get('/api/employees/')
        self.assertEqual(admin_response.status_code, 200)
        saved_profile = next(
            profile for profile in admin_response.data
            if profile['username'] == 'private-details'
        )
        self.assertEqual(saved_profile['aadhaar_number'], '123456789012')
        self.assertEqual(saved_profile['account_number'], '001234567890')

    def test_employee_creation_validates_aadhaar_and_ifsc(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)

        for field, value in (
            ('aadhaar_number', '12345'),
            ('ifsc_code', 'not-an-ifsc'),
        ):
            with self.subTest(field=field):
                response = self.client.post(
                    '/api/employees/create/',
                    {
                        **self.registration_data,
                        'employee_id': f'EMP-INVALID-{field.upper()}',
                        'username': f'invalid-{field}',
                        field: value,
                    },
                    format='multipart',
                )
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.data)

    def test_admin_can_edit_and_delete_employee_accounts(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        employee = EmployeeProfile.objects.get(employee_id='EMP-TEST-001')
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        new_office_location = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Remote',
        )
        new_department = OrganizationOption.objects.create(
            category=OrganizationOption.Category.DEPARTMENT,
            name='Operations',
        )

        update_response = self.client.patch(
            f'/api/employees/{employee.pk}/',
            {
                'designation': 'Senior People Specialist',
                'role': 'team_leader',
                'username': 'jordan-lead',
                'office_location_id': new_office_location.pk,
                'department_id': new_department.pk,
                'office_phone': '+1 (555) 555-7878',
                'personal_email': 'jordan.updated@example.com',
                'additional_contact_number': '+91 98765 43210',
                'additional_contact_relation': 'Father',
                'basic_qualification': 'graduate',
                'qualification_details': 'BSc Computer Science',
                'address': '2 Updated Street\nKozhikode',
                'aadhaar_number': '123456789012',
                'bank_name': 'Example Bank',
                'account_number': '001234567890',
                'ifsc_code': 'exmp0123456',
                'date_of_joining': '2021-03-04',
                'date_of_leaving': '2025-04-05',
                'basic_salary': '72000.25',
            },
            format='json',
        )

        self.assertEqual(update_response.status_code, 200, update_response.data)
        employee.refresh_from_db()
        self.assertEqual(employee.designation, 'Senior People Specialist')
        self.assertEqual(employee.role, 'team_leader')
        self.assertEqual(employee.user.username, 'jordan-lead')
        self.assertEqual(employee.office_location, new_office_location)
        self.assertEqual(employee.department, new_department)
        self.assertEqual(employee.office_phone, '+1 (555) 555-7878')
        self.assertEqual(employee.personal_email, 'jordan.updated@example.com')
        self.assertEqual(employee.additional_contact_relation, 'Father')
        self.assertEqual(
            employee.qualification_details,
            'BSc Computer Science',
        )
        self.assertEqual(employee.address, '2 Updated Street\nKozhikode')
        self.assertEqual(employee.aadhaar_number, '123456789012')
        self.assertEqual(employee.bank_name, 'Example Bank')
        self.assertEqual(employee.account_number, '001234567890')
        self.assertEqual(employee.ifsc_code, 'EXMP0123456')
        self.assertEqual(employee.date_of_joining.isoformat(), '2021-03-04')
        self.assertEqual(employee.date_of_leaving.isoformat(), '2025-04-05')
        self.assertEqual(str(employee.basic_salary), '72000.25')

        delete_response = self.client.delete(f'/api/employees/{employee.pk}/')
        self.assertEqual(delete_response.status_code, 204)
        employee.refresh_from_db()
        employee.user.refresh_from_db()
        self.assertIsNotNone(employee.deleted_at)
        self.assertFalse(employee.user.is_active)
        self.assertTrue(User.objects.filter(username='jordan-lead').exists())

        active_response = self.client.get('/api/employees/')
        disabled_response = self.client.get('/api/employees/?status=disabled')
        deleted_response = self.client.get('/api/employees/?status=deleted')
        self.assertEqual(active_response.data, [])
        self.assertEqual(disabled_response.data, [])
        self.assertEqual(len(deleted_response.data), 1)
        self.assertTrue(deleted_response.data[0]['is_deleted'])

        restore_response = self.client.post(f'/api/employees/{employee.pk}/restore/')
        self.assertEqual(restore_response.status_code, 200, restore_response.data)
        employee.refresh_from_db()
        employee.user.refresh_from_db()
        self.assertIsNone(employee.deleted_at)
        self.assertTrue(employee.user.is_active)
        self.assertEqual(len(self.client.get('/api/employees/').data), 1)
        self.assertEqual(
            self.client.get('/api/employees/?status=deleted').data,
            [],
        )

    def test_admin_can_update_and_remove_employee_profile_picture(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        employee = EmployeeProfile.objects.get(
            user__username=self.registration_data['username'],
        )
        admin = User.objects.create_superuser(
            username='picture-admin',
            email='pic-admin@example.com',
            password='Password123!',
        )
        self.client.force_authenticate(admin)

        new_image = SimpleUploadedFile(
            name='new_photo.jpg',
            content=b'\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.\' \",#\x1c\x1c(7),01444\x1f\'9=82<.342\xff\xc0\x00\x0b\x08\x00\x01\x00\x01\x01\x01\x11\x00\xff\xc4\x00\x1f\x00\x00\x01\x05\x01\x01\x01\x01\x01\x01\x00\x00\x00\x00\x00\x00\x00\x00\x01\x02\x03\x04\x05\x06\x07\x08\t\n\x0b\xff\xda\x00\x08\x01\x01\x00\x00?\x00\xbf\x00\xff\xd9',
            content_type='image/jpeg',
        )

        update_response = self.client.patch(
            f'/api/employees/{employee.pk}/',
            {'profile_picture': new_image},
            format='multipart',
        )
        self.assertEqual(update_response.status_code, 200, update_response.data)
        employee.refresh_from_db()
        self.assertTrue(bool(employee.profile_picture))
        self.assertIn('new_photo', employee.profile_picture.name)

        # Remove photo
        remove_response = self.client.patch(
            f'/api/employees/{employee.pk}/',
            {'profile_picture': ''},
            format='multipart',
        )
        self.assertEqual(remove_response.status_code, 200, remove_response.data)
        employee.refresh_from_db()
        self.assertFalse(bool(employee.profile_picture))

    def test_admin_can_view_employee_details_and_toggle_login_access(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        employee = EmployeeProfile.objects.get(employee_id='EMP-TEST-001')
        employee_login = self.client.post(
            '/api/auth/token/',
            {
                'username': self.registration_data['username'],
                'password': self.registration_data['password'],
            },
            format='json',
        )
        self.assertEqual(employee_login.status_code, 200, employee_login.data)
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)

        detail_response = self.client.get(f'/api/employees/{employee.pk}/')
        self.assertEqual(detail_response.status_code, 200, detail_response.data)
        self.assertEqual(detail_response.data['phone_number'], '+1 (555) 555-1212')
        self.assertTrue(detail_response.data['is_active'])

        disable_response = self.client.patch(
            f'/api/employees/{employee.pk}/login-access/',
            {'is_active': False},
            format='json',
        )
        self.assertEqual(disable_response.status_code, 200, disable_response.data)
        self.assertFalse(disable_response.data['is_active'])
        self.assertEqual(self.client.get('/api/employees/').data, [])
        disabled_list_response = self.client.get('/api/employees/?status=disabled')
        self.assertEqual(len(disabled_list_response.data), 1)
        self.assertEqual(disabled_list_response.data[0]['id'], employee.pk)
        employee.user.refresh_from_db()
        self.assertFalse(employee.user.is_active)

        employee_client = APIClient()
        employee_client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {employee_login.data['access']}"
        )
        current_profile_response = employee_client.get('/api/auth/me/')
        self.assertEqual(current_profile_response.status_code, 401)

        self.client.force_authenticate(admin)
        login_response = self.client.post(
            '/api/auth/token/',
            {
                'username': self.registration_data['username'],
                'password': self.registration_data['password'],
            },
            format='json',
        )
        self.assertEqual(login_response.status_code, 401)

        enable_response = self.client.patch(
            f'/api/employees/{employee.pk}/login-access/',
            {'is_active': True},
            format='json',
        )
        self.assertEqual(enable_response.status_code, 200, enable_response.data)
        self.assertTrue(enable_response.data['is_active'])
        self.assertEqual(len(self.client.get('/api/employees/').data), 1)
        self.assertEqual(self.client.get('/api/employees/?status=disabled').data, [])

    def test_admin_employee_activity_log_records_creation_disable_and_delete(self):
        admin = User.objects.create_user(
            username='activity-admin',
            password='Correct-Horse-Battery-27!',
            is_staff=True,
        )
        admin_profile = EmployeeProfile.objects.create(
            user=admin,
            employee_id='ADM-ACT-001',
            full_name='Activity Admin',
            designation='Administrator',
            role=EmployeeProfile.Role.ADMIN,
            date_of_birth=date(1980, 1, 1),
            phone_number='5550000000',
        )
        self.client.force_authenticate(admin)

        create_response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-ACT-001',
                'username': 'activity-employee',
            },
            format='multipart',
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)
        employee_id = create_response.data['id']

        disable_response = self.client.patch(
            f'/api/employees/{employee_id}/login-access/',
            {'is_active': False},
            format='json',
        )
        self.assertEqual(disable_response.status_code, 200, disable_response.data)
        self.client.patch(
            f'/api/employees/{employee_id}/login-access/',
            {'is_active': False},
            format='json',
        )
        delete_response = self.client.delete(f'/api/employees/{employee_id}/')
        self.assertEqual(delete_response.status_code, 204)
        restore_response = self.client.post(
            f'/api/employees/{employee_id}/restore/',
        )
        self.assertEqual(restore_response.status_code, 200, restore_response.data)
        disable_again_response = self.client.patch(
            f'/api/employees/{employee_id}/login-access/',
            {'is_active': False},
            format='json',
        )
        self.assertEqual(
            disable_again_response.status_code,
            200,
            disable_again_response.data,
        )
        enable_response = self.client.patch(
            f'/api/employees/{employee_id}/login-access/',
            {'is_active': True},
            format='json',
        )
        self.assertEqual(enable_response.status_code, 200, enable_response.data)

        events_response = self.client.get('/api/admin/employee-management-events/')

        self.assertEqual(events_response.status_code, 200, events_response.data)
        self.assertEqual(
            [event['action'] for event in events_response.data],
            ['enabled', 'disabled', 'restored', 'deleted', 'disabled', 'created'],
        )
        for event in events_response.data:
            self.assertEqual(event['employee_identifier'], 'EMP-ACT-001')
            self.assertEqual(event['employee_name'], 'Jordan Lee')
            self.assertEqual(event['performed_by_employee_id'], admin_profile.employee_id)
            self.assertEqual(event['performed_by_name'], 'Activity Admin')
        self.assertEqual(
            EmployeeManagementEvent.objects.filter(
                employee_identifier='EMP-ACT-001',
                action=EmployeeManagementEvent.Action.DISABLED,
            ).count(),
            2,
        )

        manager = User.objects.create_user(
            username='activity-viewer',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=manager,
            employee_id='EMP-ACT-002',
            full_name='Activity Viewer',
            designation='Employee',
            role=EmployeeProfile.Role.EMPLOYEE,
            date_of_birth=date(1995, 1, 1),
            phone_number='5557654321',
        )
        self.client.force_authenticate(manager)
        self.assertEqual(
            self.client.get('/api/admin/employee-management-events/').status_code,
            403,
        )

    def test_public_registration_is_recorded_as_self_created(self):
        response = self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        self.assertEqual(response.status_code, 201, response.data)
        event = EmployeeManagementEvent.objects.get(
            action=EmployeeManagementEvent.Action.CREATED,
        )
        self.assertEqual(event.employee_identifier, 'EMP-TEST-001')
        self.assertEqual(event.performed_by_employee_id, 'EMP-TEST-001')
        self.assertEqual(event.performed_by_name, 'Jordan Lee')

    def test_admin_can_reset_employee_password(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        employee = EmployeeProfile.objects.get(employee_id='EMP-TEST-001')
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.client.force_authenticate(admin)
        new_password = 'New-Strong-Horse-Battery-993!'

        mismatch_response = self.client.post(
            f'/api/employees/{employee.pk}/reset-password/',
            {'password': new_password, 'confirm_password': 'not-matching'},
            format='json',
        )
        self.assertEqual(mismatch_response.status_code, 400)
        self.assertTrue(employee.user.check_password(self.registration_data['password']))

        reset_response = self.client.post(
            f'/api/employees/{employee.pk}/reset-password/',
            {'password': new_password, 'confirm_password': new_password},
            format='json',
        )
        self.assertEqual(reset_response.status_code, 200, reset_response.data)
        employee.user.refresh_from_db()
        self.assertTrue(employee.user.check_password(new_password))
        self.assertFalse(employee.user.check_password(self.registration_data['password']))

    def test_admin_cannot_disable_own_login(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        profile = EmployeeProfile.objects.create(
            user=admin,
            employee_id='ADM-001',
            full_name='Root Admin',
            designation='Administrator',
            role=EmployeeProfile.Role.ADMIN,
            date_of_birth=date(1980, 1, 1),
            phone_number='5550000000',
        )
        self.client.force_authenticate(admin)

        response = self.client.patch(
            f'/api/employees/{profile.pk}/login-access/',
            {'is_active': False},
            format='json',
        )

        self.assertEqual(response.status_code, 403)
        admin.refresh_from_db()
        self.assertTrue(admin.is_active)

    def test_admin_cannot_delete_own_account(self):
        admin = User.objects.create_superuser(
            username='root-admin',
            email='admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        profile = EmployeeProfile.objects.create(
            user=admin,
            employee_id='ADM-001',
            full_name='Root Admin',
            designation='Administrator',
            role=EmployeeProfile.Role.ADMIN,
            date_of_birth=date(1980, 1, 1),
            phone_number='5550000000',
        )
        self.client.force_authenticate(admin)

        response = self.client.delete(f'/api/employees/{profile.pk}/')

        self.assertEqual(response.status_code, 403)
        self.assertTrue(User.objects.filter(pk=admin.pk).exists())

    def test_manager_cannot_list_or_edit_all_employee_accounts(self):
        manager = User.objects.create_user(
            username='manager',
            password='Correct-Horse-Battery-27!',
        )
        profile = EmployeeProfile.objects.create(
            user=manager,
            employee_id='MGR-001',
            full_name='Morgan Manager',
            designation='Operations Manager',
            role=EmployeeProfile.Role.MANAGER,
            date_of_birth=date(1990, 1, 1),
            phone_number='5551234567',
        )
        self.client.force_authenticate(manager)

        self.assertEqual(self.client.get('/api/employees/').status_code, 403)
        self.assertEqual(
            self.client.patch(
                f'/api/employees/{profile.pk}/',
                {'designation': 'Administrator'},
                format='json',
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/employees/{profile.pk}/login-access/',
                {'is_active': False},
                format='json',
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                f'/api/employees/{profile.pk}/reset-password/',
                {
                    'password': 'New-Strong-Horse-Battery-993!',
                    'confirm_password': 'New-Strong-Horse-Battery-993!',
                },
                format='json',
            ).status_code,
            403,
        )

    def test_administrator_can_grant_employee_directory_access(self):
        admin = User.objects.create_user(
            username='admin',
            password='Correct-Horse-Battery-27!',
            is_staff=True,
        )
        EmployeeProfile.objects.create(
            user=admin,
            employee_id='ADM-001',
            full_name='Admin User',
            designation='Administrator',
            role=EmployeeProfile.Role.ADMIN,
            date_of_birth=date(1980, 1, 1),
            phone_number='5550000000',
        )
        self.client.force_authenticate(admin)

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'can_manage_employee_directory': 'true',
                'can_manage_inventory': 'true',
                'can_manage_sales': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(response.data['can_manage_employee_directory'])
        self.assertTrue(response.data['can_manage_inventory'])
        self.assertTrue(response.data['can_manage_sales'])

        response = self.client.patch(
            f"/api/employees/{response.data['id']}/",
            {'can_manage_employee_directory': False},
            format='json',
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(response.data['can_manage_employee_directory'])

        response = self.client.patch(
            f"/api/employees/{response.data['id']}/",
            {'can_manage_inventory': False},
            format='json',
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(response.data['can_manage_inventory'])

        response = self.client.patch(
            f"/api/employees/{response.data['id']}/",
            {'can_manage_sales': False},
            format='json',
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(response.data['can_manage_sales'])

    def test_directory_manager_can_manage_non_admins_only(self):
        manager = User.objects.create_user(
            username='directory-manager',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=manager,
            employee_id='MGR-DIR-001',
            full_name='Directory Manager',
            designation='Office Manager',
            role=EmployeeProfile.Role.MANAGER,
            can_manage_employee_directory=True,
            date_of_birth=date(1990, 1, 1),
            phone_number='5551234567',
        )
        employee = User.objects.create_user(
            username='directory-employee',
            password='Correct-Horse-Battery-27!',
        )
        employee_profile = EmployeeProfile.objects.create(
            user=employee,
            employee_id='EMP-DIR-001',
            full_name='Directory Employee',
            designation='Assistant',
            role=EmployeeProfile.Role.EMPLOYEE,
            date_of_birth=date(1995, 1, 1),
            phone_number='5557654321',
        )
        admin = User.objects.create_user(
            username='protected-admin',
            password='Correct-Horse-Battery-27!',
            is_staff=True,
        )
        admin_profile = EmployeeProfile.objects.create(
            user=admin,
            employee_id='ADM-DIR-001',
            full_name='Protected Admin',
            designation='Administrator',
            role=EmployeeProfile.Role.ADMIN,
            date_of_birth=date(1980, 1, 1),
            phone_number='5550000000',
        )
        self.client.force_authenticate(manager)

        list_response = self.client.get('/api/employees/')

        self.assertEqual(list_response.status_code, 200, list_response.data)
        listed_ids = {item['id'] for item in list_response.data}
        self.assertIn(employee_profile.pk, listed_ids)
        self.assertNotIn(admin_profile.pk, listed_ids)
        self.assertEqual(
            self.client.patch(
                f'/api/employees/{employee_profile.pk}/',
                {'designation': 'Senior Assistant'},
                format='json',
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/employees/{employee_profile.pk}/',
                {'can_manage_employee_directory': True},
                format='json',
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f'/api/employees/{admin_profile.pk}/').status_code,
            404,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/employees/{admin_profile.pk}/login-access/',
                {'is_active': False},
                format='json',
            ).status_code,
            404,
        )

    def test_manager_can_create_employees_and_team_leaders_only(self):
        manager = User.objects.create_user(
            username='manager',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=manager,
            employee_id='MGR-001',
            full_name='Morgan Manager',
            designation='Operations Manager',
            role=EmployeeProfile.Role.MANAGER,
            date_of_birth=date(1990, 1, 1),
            phone_number='5551234567',
        )
        self.client.force_authenticate(manager)

        for role in ('employee', 'team_leader'):
            with self.subTest(role=role):
                response = self.client.post(
                    '/api/employees/create/',
                    {
                        **self.registration_data,
                        'employee_id': f'EMP-{role.upper()}',
                        'username': f'managed-{role}',
                        'role': role,
                    },
                    format='multipart',
                )
                self.assertEqual(response.status_code, 201, response.data)

        for role in ('manager', 'admin'):
            with self.subTest(forbidden_role=role):
                response = self.client.post(
                    '/api/employees/create/',
                    {
                        **self.registration_data,
                        'employee_id': f'EMP-{role.upper()}',
                        'username': f'managed-{role}',
                        'role': role,
                    },
                    format='multipart',
                )
                self.assertEqual(response.status_code, 403)

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-DIRECTORY-ACCESS',
                'username': 'managed-directory-access',
                'role': 'employee',
                'can_manage_employee_directory': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(username='managed-directory-access').exists())

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-INVENTORY-ACCESS',
                'username': 'managed-inventory-access',
                'role': 'employee',
                'can_manage_inventory': 'true',
                'can_manage_sales': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(username='managed-inventory-access').exists())

        response = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-SALES-ACCESS',
                'username': 'managed-sales-access',
                'role': 'employee',
                'can_manage_sales': 'true',
            },
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(username='managed-sales-access').exists())

    def test_regular_employee_cannot_create_accounts(self):
        self.client.post(
            '/api/employees/register/',
            self.registration_data,
            format='multipart',
        )
        employee = User.objects.get(username='jordan')
        self.client.force_authenticate(employee)

        response = self.client.post(
            '/api/employees/create/',
            {**self.registration_data, 'employee_id': 'EMP-NEW', 'username': 'another'},
            format='multipart',
        )

        self.assertEqual(response.status_code, 403)

    def test_staff_with_directory_access_can_create_employee_accounts(self):
        staff_user = User.objects.create_user(
            username='staff-dir-mgr',
            password='Correct-Horse-Battery-27!',
        )
        EmployeeProfile.objects.create(
            user=staff_user,
            employee_id='EMP-DIR-MGR',
            full_name='Staff Directory Manager',
            role=EmployeeProfile.Role.EMPLOYEE,
            can_manage_employee_directory=True,
            date_of_birth=date(1995, 1, 1),
            phone_number='5551234567',
        )
        self.client.force_authenticate(staff_user)

        me_resp = self.client.get('/api/auth/me/')
        self.assertIn('employee', me_resp.data['can_create_roles'])

        create_resp = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-BY-STAFF',
                'username': 'created-by-staff',
                'role': 'employee',
            },
            format='multipart',
        )
        self.assertEqual(create_resp.status_code, 201)
        self.assertTrue(User.objects.filter(username='created-by-staff').exists())

        forbidden_resp = self.client.post(
            '/api/employees/create/',
            {
                **self.registration_data,
                'employee_id': 'EMP-FORBIDDEN',
                'username': 'created-forbidden',
                'role': 'manager',
            },
            format='multipart',
        )
        self.assertEqual(forbidden_resp.status_code, 403)


class InventoryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.location = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Head Office',
        )
        self.admin = User.objects.create_superuser(
            username='inventory-admin',
            email='inventory-admin@example.com',
            password='Correct-Horse-Battery-27!',
        )
        self.employees = []
        for employee_id, username, full_name in (
            ('EMP-INV-001', 'inventory-employee-one', 'Taylor One'),
            ('EMP-INV-002', 'inventory-employee-two', 'Taylor Two'),
        ):
            user = User.objects.create_user(username=username, password='secret')
            self.employees.append(EmployeeProfile.objects.create(
                user=user,
                employee_id=employee_id,
                full_name=full_name,
                designation='Employee',
                role=EmployeeProfile.Role.EMPLOYEE,
                date_of_birth=date(1995, 1, 1),
                phone_number='5551234567',
            ))
        self.item_data = {
            'purchase_date': '2025-02-14',
            'office_location_id': self.location.pk,
            'item_type': 'laptop',
            'charger_status': 'with_charger',
            'amount': '1299.50',
            'model_number': 'ThinkPad X1',
            'serial_number': 'SN-001',
            'assigned_employee_ids': [employee.pk for employee in self.employees],
        }

    def test_inventory_requires_inventory_management_access(self):
        self.assertEqual(self.client.get('/api/inventory-items/').status_code, 401)

        employee_user = self.employees[0].user
        self.client.force_authenticate(employee_user)
        self.assertEqual(self.client.get('/api/inventory-items/').status_code, 403)
        self.assertEqual(self.client.get('/api/inventory-assignees/').status_code, 403)

    def test_inventory_manager_can_manage_inventory_without_employee_directory_access(self):
        manager_user = User.objects.create_user(
            username='inventory-manager',
            password='Correct-Horse-Battery-27!',
        )
        manager_profile = EmployeeProfile.objects.create(
            user=manager_user,
            employee_id='MGR-INV-001',
            full_name='Inventory Manager',
            designation='Office Manager',
            role=EmployeeProfile.Role.MANAGER,
            can_manage_inventory=True,
            date_of_birth=date(1990, 1, 1),
            phone_number='5557654321',
        )
        self.client.force_authenticate(manager_user)

        self.assertEqual(self.client.get('/api/employees/').status_code, 403)
        self.assertEqual(
            self.client.get('/api/employees/?status=disabled').status_code,
            403,
        )
        assignees_response = self.client.get('/api/inventory-assignees/')
        self.assertEqual(assignees_response.status_code, 200)
        self.assertEqual(
            {assignee['id'] for assignee in assignees_response.data},
            {employee.pk for employee in self.employees} | {manager_profile.pk},
        )
        create_response = self.client.post(
            '/api/inventory-items/',
            self.item_data,
            format='json',
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)

    def test_admin_can_create_and_list_item_with_multiple_assignees(self):
        self.client.force_authenticate(self.admin)

        create_response = self.client.post(
            '/api/inventory-items/',
            self.item_data,
            format='json',
        )

        self.assertEqual(create_response.status_code, 201, create_response.data)
        self.assertEqual(create_response.data['index_no'], 1)
        self.assertEqual(create_response.data['charger_status'], 'with_charger')
        self.assertEqual(create_response.data['office_location'], 'Head Office')
        self.assertEqual(create_response.data['amount'], '1299.50')
        self.assertEqual(
            {person['id'] for person in create_response.data['assigned_to']},
            {employee.pk for employee in self.employees},
        )
        item = InventoryItem.objects.get(pk=1)
        self.assertEqual(item.assigned_to.count(), 2)

        list_response = self.client.get('/api/inventory-items/')
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(len(list_response.data), 1)

    def test_inventory_index_increments_and_invalid_location_is_rejected(self):
        self.client.force_authenticate(self.admin)
        first_response = self.client.post(
            '/api/inventory-items/',
            self.item_data,
            format='json',
        )
        self.assertEqual(first_response.status_code, 201, first_response.data)
        self.assertEqual(first_response.data['index_no'], 1)

        second_response = self.client.post(
            '/api/inventory-items/',
            {**self.item_data, 'serial_number': 'SN-002'},
            format='json',
        )
        self.assertEqual(second_response.status_code, 201, second_response.data)
        self.assertEqual(second_response.data['index_no'], 2)

        department = OrganizationOption.objects.create(
            category=OrganizationOption.Category.DEPARTMENT,
            name='People',
        )
        invalid_location_response = self.client.post(
            '/api/inventory-items/',
            {**self.item_data, 'office_location_id': department.pk},
            format='json',
        )
        self.assertEqual(invalid_location_response.status_code, 400)

    def test_inventory_item_can_be_updated_and_deleted(self):
        self.client.force_authenticate(self.admin)
        create_response = self.client.post(
            '/api/inventory-items/',
            self.item_data,
            format='json',
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)
        item_url = f"/api/inventory-items/{create_response.data['id']}/"

        update_response = self.client.patch(
            item_url,
            {
                'item_type': 'mobile_phone',
                'charger_status': 'without_charger',
                'amount': '499.00',
                'office_location_id': self.location.pk,
                'assigned_employee_ids': [self.employees[1].pk],
            },
            format='json',
        )

        self.assertEqual(update_response.status_code, 200, update_response.data)
        self.assertEqual(update_response.data['item_type'], 'mobile_phone')
        self.assertEqual(update_response.data['charger_status'], 'without_charger')
        self.assertEqual(update_response.data['amount'], '499.00')
        self.assertEqual(
            [employee['id'] for employee in update_response.data['assigned_to']],
            [self.employees[1].pk],
        )

        delete_response = self.client.delete(item_url)
        self.assertEqual(delete_response.status_code, 204)
        self.assertFalse(InventoryItem.objects.filter(pk=create_response.data['id']).exists())

    def test_inventory_item_type_can_be_added_and_must_be_configured(self):
        self.client.force_authenticate(self.admin)
        item_type_response = self.client.post(
            '/api/organization-options/',
            {'category': 'item_type', 'name': 'Tablet'},
            format='json',
        )
        self.assertEqual(item_type_response.status_code, 201, item_type_response.data)
        options_response = self.client.get('/api/organization-options/')
        self.assertEqual(
            {option['name'] for option in options_response.data['item_types']},
            {'laptop', 'mobile_phone', 'Tablet'},
        )

        item_response = self.client.post(
            '/api/inventory-items/',
            {**self.item_data, 'item_type': 'Tablet'},
            format='json',
        )
        self.assertEqual(item_response.status_code, 201, item_response.data)
        self.assertEqual(item_response.data['item_type'], 'Tablet')
        self.assertEqual(item_response.data['amount'], '1299.50')
        protected_delete_response = self.client.delete(
            f"/api/organization-options/{item_type_response.data['id']}/"
        )
        self.assertEqual(protected_delete_response.status_code, 403)

        invalid_item_response = self.client.post(
            '/api/inventory-items/',
            {**self.item_data, 'item_type': 'Smart watch'},
            format='json',
        )
        self.assertEqual(invalid_item_response.status_code, 400)
        invalid_amount_response = self.client.post(
            '/api/inventory-items/',
            {**self.item_data, 'amount': '-1.00'},
            format='json',
        )
        self.assertEqual(invalid_amount_response.status_code, 400)

    def test_inventory_item_can_be_created_without_charger_selection(self):
        self.client.force_authenticate(self.admin)
        item_response = self.client.post(
            '/api/inventory-items/',
            {
                key: value
                for key, value in self.item_data.items()
                if key != 'charger_status'
            },
            format='json',
        )

        self.assertEqual(item_response.status_code, 201, item_response.data)
        self.assertEqual(item_response.data['charger_status'], '')
        missing_amount_response = self.client.post(
            '/api/inventory-items/',
            {key: value for key, value in self.item_data.items() if key != 'amount'},
            format='json',
        )
        self.assertEqual(missing_amount_response.status_code, 400)
