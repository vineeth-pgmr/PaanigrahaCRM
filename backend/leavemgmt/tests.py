from datetime import date, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from api.models import EmployeeProfile, OrganizationOption
from .models import LeaveAuthorityConfig, LeaveRequest

User = get_user_model()


class LeaveManagementTests(TestCase):
    def setUp(self):
        self.office = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Kozhikode',
        )
        self.dept = OrganizationOption.Category.DEPARTMENT
        self.department = OrganizationOption.objects.create(
            category=OrganizationOption.Category.DEPARTMENT,
            name='Development',
        )

        # Admin user
        self.admin_user = User.objects.create_superuser(username='adminuser', password='password123')
        self.admin_profile = EmployeeProfile.objects.create(
            user=self.admin_user,
            employee_id='ADM001',
            full_name='Admin Boss',
            designation='General Manager',
            role=EmployeeProfile.Role.ADMIN,
            office_location=self.office,
            department=self.department,
            date_of_birth=date(1985, 1, 1),
            phone_number='9876543210',
        )

        # Recommending authority (Team Leader)
        self.tl_user = User.objects.create_user(username='teamlead', password='password123')
        self.tl_profile = EmployeeProfile.objects.create(
            user=self.tl_user,
            employee_id='TL001',
            full_name='Lead Asha',
            designation='Team Lead',
            role=EmployeeProfile.Role.TEAM_LEADER,
            office_location=self.office,
            department=self.department,
            date_of_birth=date(1990, 5, 10),
            phone_number='9876543211',
        )

        # Approving authority (Manager)
        self.mgr_user = User.objects.create_user(username='manager1', password='password123')
        self.mgr_profile = EmployeeProfile.objects.create(
            user=self.mgr_user,
            employee_id='MGR001',
            full_name='Manager Rahul',
            designation='Operations Manager',
            role=EmployeeProfile.Role.MANAGER,
            office_location=self.office,
            department=self.department,
            date_of_birth=date(1988, 3, 15),
            phone_number='9876543212',
        )

        # Staff employee
        self.emp_user = User.objects.create_user(username='staffjohn', password='password123')
        self.emp_profile = EmployeeProfile.objects.create(
            user=self.emp_user,
            employee_id='EMP001',
            full_name='John Doe',
            designation='Software Engineer',
            role=EmployeeProfile.Role.EMPLOYEE,
            office_location=self.office,
            department=self.department,
            date_of_birth=date(1995, 8, 20),
            phone_number='9876543213',
        )

        # Configure Leave Authority
        LeaveAuthorityConfig.objects.create(
            recommending_authority=self.tl_profile,
            approving_authority=self.mgr_profile,
            is_global_default=True,
        )

        self.client = APIClient()

    def test_apply_full_day_leave(self):
        self.client.force_authenticate(user=self.emp_user)
        today = date.today()
        payload = {
            'leave_type': 'casual',
            'duration_type': 'full',
            'start_date': str(today + timedelta(days=2)),
            'end_date': str(today + timedelta(days=3)),
            'reason': 'Family gathering',
        }
        response = self.client.post('/api/leave-requests/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['total_days'], '2.0')
        self.assertEqual(response.data['recommending_authority_id'], self.tl_profile.id)
        self.assertEqual(response.data['approving_authority_id'], self.mgr_profile.id)

    def test_apply_half_day_leave(self):
        self.client.force_authenticate(user=self.emp_user)
        today = date.today()
        payload = {
            'leave_type': 'sick',
            'duration_type': 'half',
            'half_day_period': 'morning',
            'start_date': str(today + timedelta(days=1)),
            'reason': 'Doctor appointment',
        }
        response = self.client.post('/api/leave-requests/', payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['total_days'], '0.5')
        self.assertEqual(response.data['half_day_period'], 'morning')

    def test_recommendation_and_approval_workflow(self):
        # 1. Employee applies
        self.client.force_authenticate(user=self.emp_user)
        today = date.today()
        leave = LeaveRequest.objects.create(
            employee=self.emp_profile,
            leave_type='casual',
            duration_type='full',
            start_date=today + timedelta(days=5),
            end_date=today + timedelta(days=5),
            total_days=Decimal('1.0'),
            reason='Personal work',
            recommending_authority=self.tl_profile,
            approving_authority=self.mgr_profile,
            status=LeaveRequest.Status.PENDING,
        )

        # 2. Recommending Authority recommends
        self.client.force_authenticate(user=self.tl_user)
        rec_res = self.client.post(
            f'/api/leave-requests/{leave.id}/recommend/',
            {'remarks': 'Recommended for approval'},
            format='json',
        )
        self.assertEqual(rec_res.status_code, status.HTTP_200_OK)
        leave.refresh_from_db()
        self.assertEqual(leave.status, LeaveRequest.Status.RECOMMENDED)
        self.assertEqual(leave.recommended_by, self.tl_user)

        # 3. Approving Authority approves
        self.client.force_authenticate(user=self.mgr_user)
        appr_res = self.client.post(
            f'/api/leave-requests/{leave.id}/approve/',
            {'remarks': 'Approved, have a nice time'},
            format='json',
        )
        self.assertEqual(appr_res.status_code, status.HTTP_200_OK)
        leave.refresh_from_db()
        self.assertEqual(leave.status, LeaveRequest.Status.APPROVED)
        self.assertEqual(leave.approved_by, self.mgr_user)

    def test_leave_matrix_endpoint(self):
        today = date.today()
        # Create an approved leave
        LeaveRequest.objects.create(
            employee=self.emp_profile,
            leave_type='casual',
            duration_type='full',
            start_date=today,
            end_date=today,
            total_days=Decimal('1.0'),
            reason='Trip',
            status=LeaveRequest.Status.APPROVED,
        )

        # 1. Non-management employee should be rejected with 403 Forbidden
        self.client.force_authenticate(user=self.emp_user)
        emp_response = self.client.get(f'/api/leave-matrix/?year={today.year}&month={today.month}')
        self.assertEqual(emp_response.status_code, status.HTTP_403_FORBIDDEN)

        # 2. Manager, Team Leader, Admin, or Accounts Department should get 200 OK
        self.client.force_authenticate(user=self.mgr_user)
        response = self.client.get(f'/api/leave-matrix/?year={today.year}&month={today.month}')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('current_month', response.data)
        self.assertIn('next_month', response.data)
        self.assertIn('employees', response.data)
        self.assertTrue(len(response.data['employees']) >= 1)

        # Verify today has the leave entry in employee's leaves map
        john = next(e for e in response.data['employees'] if e['id'] == self.emp_profile.id)
        self.assertIn(today.strftime('%Y-%m-%d'), john['leaves'])
        self.assertEqual(john['leaves'][today.strftime('%Y-%m-%d')]['status'], 'approved')

    def test_office_wise_authority_configuration_and_resolution(self):
        # 1. Admin creates office-specific authority rule (e.g. Kozhikode office)
        self.client.force_authenticate(user=self.admin_user)
        kozhikode_loc = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Kozhikode Office',
        )
        post_res = self.client.post(
            '/api/leave-authorities/',
            {
                'office_location_id': kozhikode_loc.id,
                'recommending_authority_id': self.tl_profile.id,
                'approving_authority_id': self.mgr_profile.id,
                'is_global_default': False,
            },
            format='json',
        )
        self.assertEqual(post_res.status_code, status.HTTP_201_CREATED)
        config_id = post_res.data['id']
        self.assertEqual(post_res.data['office_location_name'], 'Kozhikode Office')
        self.assertEqual(post_res.data['recommending_authority_name'], self.tl_profile.full_name)

        # 2. Assign employee to Kozhikode office and apply for leave
        self.emp_profile.office_location = kozhikode_loc
        self.emp_profile.save()

        self.client.force_authenticate(user=self.emp_user)
        today = date.today()
        apply_res = self.client.post(
            '/api/leave-requests/',
            {
                'leave_type': 'casual',
                'duration_type': 'full',
                'start_date': (today + timedelta(days=2)).strftime('%Y-%m-%d'),
                'end_date': (today + timedelta(days=3)).strftime('%Y-%m-%d'),
                'reason': 'Visiting family in Kozhikode',
            },
            format='json',
        )
        self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(apply_res.data['recommending_authority_id'], self.tl_profile.id)
        self.assertEqual(apply_res.data['approving_authority_id'], self.mgr_profile.id)

        # 3. Admin can delete the office authority config
        self.client.force_authenticate(user=self.admin_user)
        del_res = self.client.delete(f'/api/leave-authorities/{config_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertFalse(LeaveAuthorityConfig.objects.filter(pk=config_id).exists())

    def test_admin_delete_leave_requests_including_approved(self):
        today = date.today()
        # Create an approved leave request
        approved_leave = LeaveRequest.objects.create(
            employee=self.emp_profile,
            leave_type='sick',
            duration_type='full',
            start_date=today,
            end_date=today,
            total_days=Decimal('1.0'),
            reason='Medical checkup',
            status=LeaveRequest.Status.APPROVED,
        )

        # 1. Non-admin employee cannot delete leave request
        self.client.force_authenticate(user=self.emp_user)
        del_res_emp = self.client.delete(f'/api/leave-requests/{approved_leave.id}/')
        self.assertEqual(del_res_emp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(LeaveRequest.objects.filter(pk=approved_leave.id).exists())

        # 2. Admin can delete the approved leave request
        self.client.force_authenticate(user=self.admin_user)
        del_res_admin = self.client.delete(f'/api/leave-requests/{approved_leave.id}/')
        self.assertEqual(del_res_admin.status_code, status.HTTP_200_OK)
        self.assertFalse(LeaveRequest.objects.filter(pk=approved_leave.id).exists())

    def test_secondary_recommending_authority_workflow(self):
        # Create a second recommending authority (e.g. Assistant Team Lead)
        asst_tl_user = User.objects.create_user(username='asstlead', password='password123')
        asst_tl_profile = EmployeeProfile.objects.create(
            user=asst_tl_user,
            employee_id='ATL001',
            full_name='Asst Lead Biju',
            designation='Assistant Team Lead',
            role=EmployeeProfile.Role.TEAM_LEADER,
            office_location=self.office,
            department=self.department,
            date_of_birth=date(1992, 4, 12),
            phone_number='9876543299',
        )

        # Admin configures authorities with two recommending authorities
        self.client.force_authenticate(user=self.admin_user)
        cfg_res = self.client.post(
            '/api/leave-authorities/',
            {
                'recommending_authority_id': self.tl_profile.id,
                'recommending_authority_2_id': asst_tl_profile.id,
                'approving_authority_id': self.mgr_profile.id,
                'is_global_default': True,
            },
            format='json',
        )
        self.assertEqual(cfg_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cfg_res.data['recommending_authority_2_name'], asst_tl_profile.full_name)

        # Employee applies for leave
        self.client.force_authenticate(user=self.emp_user)
        today = date.today()
        apply_res = self.client.post(
            '/api/leave-requests/',
            {
                'leave_type': 'casual',
                'duration_type': 'full',
                'start_date': (today + timedelta(days=5)).strftime('%Y-%m-%d'),
                'end_date': (today + timedelta(days=5)).strftime('%Y-%m-%d'),
                'reason': 'Family function',
            },
            format='json',
        )
        self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)
        leave_id = apply_res.data['id']
        self.assertEqual(apply_res.data['recommending_authority_id'], self.tl_profile.id)
        self.assertEqual(apply_res.data['recommending_authority_2_id'], asst_tl_profile.id)

        # The 2nd recommending authority can recommend it!
        self.client.force_authenticate(user=asst_tl_user)
        rec_res = self.client.post(f'/api/leave-requests/{leave_id}/recommend/', {'remarks': 'Recommended by Asst Lead'}, format='json')
        self.assertEqual(rec_res.status_code, status.HTTP_200_OK)
        self.assertEqual(rec_res.data['status'], 'recommended')

    def test_monthly_leave_report_json_and_excel(self):
        today = date.today()
        LeaveRequest.objects.create(
            employee=self.emp_profile,
            leave_type='annual',
            duration_type='full',
            start_date=today,
            end_date=today,
            total_days=Decimal('1.0'),
            reason='Annual leave',
            status=LeaveRequest.Status.APPROVED,
        )

        # 1. Non-managers cannot access leave report
        self.client.force_authenticate(user=self.emp_user)
        emp_res = self.client.get(f'/api/leave-report/?year={today.year}&month={today.month}')
        self.assertEqual(emp_res.status_code, status.HTTP_403_FORBIDDEN)

        # 2. Managers/Admins can access JSON report
        self.client.force_authenticate(user=self.admin_user)
        json_res = self.client.get(f'/api/leave-report/?year={today.year}&month={today.month}')
        self.assertEqual(json_res.status_code, status.HTTP_200_OK)
        self.assertIn('summary', json_res.data)
        self.assertIn('records', json_res.data)
        self.assertTrue(json_res.data['summary']['total_applications'] >= 1)

        # 3. Excel/CSV export
        csv_res = self.client.get(f'/api/leave-report/?year={today.year}&month={today.month}&format=excel')
        self.assertEqual(csv_res.status_code, status.HTTP_200_OK)
        self.assertEqual(csv_res['Content-Type'], 'text/csv; charset=utf-8')
        self.assertIn('PAANIGRAHA CRM - MONTHLY LEAVE & ATTENDANCE REPORT', csv_res.content.decode('utf-8'))

    def test_employee_role_recommending_authority_access(self):
        """
        Verify that a staff member with role 'employee' (like Aswathi) who is configured
        as recommending authority (e.g. recommending_authority_2 for an office) has full authority
        access: is_leave_authority, can_manage_leaves, can see pending actions, and can recommend.
        """
        vatakara = OrganizationOption.objects.create(
            category=OrganizationOption.Category.OFFICE_LOCATION,
            name='Vatakara Office',
        )

        aswathi_user = User.objects.create_user(username='aswathivdk', password='password123')
        aswathi_profile = EmployeeProfile.objects.create(
            user=aswathi_user,
            employee_id='VDK001',
            full_name='Aswathi Valsan V T',
            designation='Sales Officer',
            role=EmployeeProfile.Role.EMPLOYEE,
            office_location=vatakara,
            department=self.department,
            date_of_birth=date(1996, 2, 2),
            phone_number='9876543299',
        )

        applicant_user = User.objects.create_user(username='surya_applicant', password='password123')
        applicant_profile = EmployeeProfile.objects.create(
            user=applicant_user,
            employee_id='VDK002',
            full_name='Surya Anoop',
            designation='Accountant',
            role=EmployeeProfile.Role.EMPLOYEE,
            office_location=vatakara,
            department=self.department,
            date_of_birth=date(1997, 3, 3),
            phone_number='9876543298',
        )

        # Configure Vatakara office with Aswathi as recommending_authority_2
        LeaveAuthorityConfig.objects.create(
            office_location=vatakara,
            recommending_authority=self.tl_profile,
            recommending_authority_2=aswathi_profile,
            approving_authority=self.mgr_profile,
            is_global_default=False,
        )

        # 1. Check current employee serializer returns is_leave_authority=True
        self.client.force_authenticate(user=aswathi_user)
        me_res = self.client.get('/api/auth/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertTrue(me_res.data.get('is_leave_authority'))

        # 2. Check leave summary recognizes authority
        summary_res = self.client.get('/api/leave-summary/')
        self.assertEqual(summary_res.status_code, status.HTTP_200_OK)
        self.assertTrue(summary_res.data.get('can_manage_leaves'))

        # 3. Surya applies for leave
        self.client.force_authenticate(user=applicant_user)
        today = date.today()
        apply_res = self.client.post(
            '/api/leave-requests/',
            {
                'leave_type': 'casual',
                'duration_type': 'full',
                'start_date': str(today + timedelta(days=2)),
                'end_date': str(today + timedelta(days=2)),
                'reason': 'Personal work',
            },
            format='json',
        )
        self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)
        leave_id = apply_res.data['id']

        # 4. Aswathi fetches leave requests and sees can_recommend=True
        self.client.force_authenticate(user=aswathi_user)
        req_res = self.client.get('/api/leave-requests/?scope=pending_my_action')
        self.assertEqual(req_res.status_code, status.HTTP_200_OK)
        found = [r for r in req_res.data if r['id'] == leave_id]
        self.assertEqual(len(found), 1)
        self.assertTrue(found[0]['can_recommend'])

        # 5. Aswathi recommends the leave request!
        rec_res = self.client.post(
            f'/api/leave-requests/{leave_id}/recommend/',
            {'remarks': 'Endorsed and recommended by Aswathi'},
            format='json',
        )
        self.assertEqual(rec_res.status_code, status.HTTP_200_OK)
        self.assertEqual(rec_res.data['status'], 'recommended')
        self.assertEqual(rec_res.data['recommended_by_name'], 'Aswathi Valsan V T')
