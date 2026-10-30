import os
import sqlite3
import sys
from pathlib import Path

# Setup Django environment
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'pgcrm_main.settings')

import django
django.setup()

from django.contrib.auth.models import User
from django.db import transaction
from api.models import (
    OrganizationOption,
    EmployeeProfile,
    EmployeeManagementEvent,
    InventoryItem,
)
from accountsmgmt.models import SalesPlan, SalesEntry


def dict_factory(cursor, row):
    return {col[0]: row[idx] for idx, col in enumerate(cursor.description)}


def run_migration(dry_run=True):
    sqlite_path = BASE_DIR / 'db.sqlite3'
    if not sqlite_path.exists():
        print(f"SQLite database not found at {sqlite_path}")
        return

    conn = sqlite3.connect(sqlite_path)
    conn.row_factory = dict_factory
    cur = conn.cursor()

    print(f"--- Starting Migration from {sqlite_path} to Supabase (dry_run={dry_run}) ---")

    with transaction.atomic():
        # 1. Organization Options
        print("\n1. Syncing Organization Options...")
        cur.execute("SELECT * FROM api_organizationoption")
        sqlite_orgs = cur.fetchall()
        org_map = {}  # sqlite_id -> supabase instance

        for o in sqlite_orgs:
            cat = o['category']
            name = o['name']
            existing = OrganizationOption.objects.filter(category=cat, name=name).first()
            if existing:
                org_map[o['id']] = existing
                print(f"  [OrgOption] Reusing existing {cat}: {name} (ID: {existing.id})")
            else:
                if dry_run:
                    print(f"  [OrgOption] Would create {cat}: {name}")
                    # Dummy object for dry run mapping
                    org_map[o['id']] = OrganizationOption(category=cat, name=name)
                else:
                    new_org = OrganizationOption.objects.create(category=cat, name=name)
                    org_map[o['id']] = new_org
                    print(f"  [OrgOption] Created {cat}: {name} (ID: {new_org.id})")

        # 2. Users
        print("\n2. Syncing Users...")
        cur.execute("SELECT * FROM auth_user")
        sqlite_users = cur.fetchall()
        user_map = {}  # sqlite_id -> supabase instance

        admin_user = User.objects.filter(is_superuser=True).first()

        for u in sqlite_users:
            username = u['username']
            # If it's the generic local admin, match with Supabase admin
            if username == 'admin':
                if admin_user:
                    user_map[u['id']] = admin_user
                    print(f"  [User] Mapping local admin (id {u['id']}) to Supabase admin ({admin_user.username}, id {admin_user.id})")
                    continue

            existing_user = User.objects.filter(username=username).first()
            if existing_user:
                user_map[u['id']] = existing_user
                print(f"  [User] User {username} already exists (id {existing_user.id})")
            else:
                if dry_run:
                    print(f"  [User] Would create user {username}")
                    user_map[u['id']] = User(username=username)
                else:
                    new_user = User.objects.create(
                        username=username,
                        password=u['password'],
                        first_name=u['first_name'] or '',
                        last_name=u['last_name'] or '',
                        email=u['email'] or '',
                        is_staff=bool(u['is_staff']),
                        is_active=bool(u['is_active']),
                        is_superuser=bool(u['is_superuser']),
                        date_joined=u['date_joined'],
                        last_login=u['last_login'],
                    )
                    user_map[u['id']] = new_user
                    print(f"  [User] Created user {username} (id {new_user.id})")

        # 3. Employee Profiles
        print("\n3. Syncing Employee Profiles...")
        cur.execute("SELECT * FROM api_employeeprofile")
        sqlite_profiles = cur.fetchall()
        profile_map = {}  # sqlite_id -> supabase instance

        for p in sqlite_profiles:
            emp_id = p['employee_id']
            existing_prof = EmployeeProfile.objects.filter(employee_id=emp_id).first()
            if existing_prof:
                profile_map[p['id']] = existing_prof
                print(f"  [Profile] Profile {emp_id} ({p['full_name']}) already exists (id {existing_prof.id})")
            else:
                target_user = user_map.get(p['user_id'])
                target_office = org_map.get(p['office_location_id'])
                target_dept = org_map.get(p['department_id'])

                if dry_run:
                    print(f"  [Profile] Would create profile {emp_id} ({p['full_name']}) for user {target_user.username}")
                    profile_map[p['id']] = EmployeeProfile(employee_id=emp_id, full_name=p['full_name'])
                else:
                    new_prof = EmployeeProfile.objects.create(
                        user=target_user,
                        employee_id=emp_id,
                        full_name=p['full_name'],
                        designation=p['designation'],
                        office_location=target_office,
                        department=target_dept,
                        role=p['role'],
                        can_manage_employee_directory=bool(p.get('can_manage_employee_directory', 0)),
                        can_manage_inventory=bool(p.get('can_manage_inventory', 0)),
                        can_manage_sales=bool(p.get('can_manage_sales', 0)),
                        date_of_birth=p['date_of_birth'],
                        phone_number=p['phone_number'],
                        additional_contact_number=p.get('additional_contact_number') or '',
                        additional_contact_relation=p.get('additional_contact_relation') or '',
                        office_phone=p.get('office_phone') or '',
                        personal_email=p.get('personal_email') or '',
                        basic_qualification=p.get('basic_qualification') or '',
                        qualification_details=p.get('qualification_details') or '',
                        address=p.get('address') or '',
                        aadhaar_number=p.get('aadhaar_number') or '',
                        bank_name=p.get('bank_name') or '',
                        account_number=p.get('account_number') or '',
                        ifsc_code=p.get('ifsc_code') or '',
                        date_of_joining=p.get('date_of_joining'),
                        date_of_leaving=p.get('date_of_leaving'),
                        basic_salary=p.get('basic_salary'),
                        profile_picture=p.get('profile_picture') or '',
                        deleted_at=p.get('deleted_at'),
                    )
                    profile_map[p['id']] = new_prof
                    print(f"  [Profile] Created profile {emp_id} ({p['full_name']}) (id {new_prof.id})")

        # 4. Sales Plans
        print("\n4. Syncing Sales Plans...")
        cur.execute("SELECT * FROM accountsmgmt_salesplan")
        sqlite_plans = cur.fetchall()
        plan_map = {}  # sqlite_id -> supabase instance

        for sp in sqlite_plans:
            existing_plan = SalesPlan.objects.filter(name=sp['name']).first()
            if existing_plan:
                plan_map[sp['id']] = existing_plan
                print(f"  [Plan] Reusing existing plan {sp['name']} (id {existing_plan.id})")
            else:
                if dry_run:
                    print(f"  [Plan] Would create plan {sp['name']}")
                    plan_map[sp['id']] = SalesPlan(name=sp['name'])
                else:
                    new_plan = SalesPlan.objects.create(
                        name=sp['name'],
                        amount=sp['amount'],
                        duration_months=sp['duration_months'],
                    )
                    plan_map[sp['id']] = new_plan
                    print(f"  [Plan] Created plan {sp['name']} (id {new_plan.id})")

        # 5. Sales Entries
        print("\n5. Syncing Sales Entries...")
        cur.execute("SELECT * FROM accountsmgmt_salesentry")
        sqlite_sales = cur.fetchall()

        for s in sqlite_sales:
            rec_num = s['receipt_number']
            existing_sale = SalesEntry.objects.filter(receipt_number=rec_num).first()
            if existing_sale:
                print(f"  [Sale] Receipt {rec_num} ({s['client_name']}) already exists (id {existing_sale.id})")
            else:
                target_cre = profile_map.get(s['cre_id'])
                target_plan = plan_map.get(s['plan_id'])
                target_office = org_map.get(s.get('office_location_id'))

                if dry_run:
                    print(f"  [Sale] Would create sale receipt {rec_num} for client {s['client_name']} with CRE {getattr(target_cre, 'full_name', 'N/A')}")
                else:
                    new_sale = SalesEntry.objects.create(
                        sale_date=s['sale_date'],
                        receipt_number=rec_num,
                        payor_name=s['payor_name'],
                        client_name=s['client_name'],
                        mobile_number=s.get('mobile_number') or '',
                        address=s.get('address') or '',
                        payment_method=s.get('payment_method') or 'UPI',
                        office_location=target_office,
                        plan=target_plan,
                        plan_expiry_date=s['plan_expiry_date'],
                        amount=s['amount'],
                        amount_received=s.get('amount_received'),
                        refund_amount=s.get('refund_amount') or 0,
                        cre=target_cre,
                        payment_status=s.get('payment_status') or 'paid',
                        deleted_at=s.get('deleted_at'),
                    )
                    if s.get('created_at'):
                        SalesEntry.objects.filter(id=new_sale.id).update(created_at=s['created_at'])
                    print(f"  [Sale] Created sale receipt {rec_num} (id {new_sale.id})")

        # 6. Inventory Items
        print("\n6. Syncing Inventory Items...")
        cur.execute("SELECT * FROM api_inventoryitem")
        sqlite_inv = cur.fetchall()

        for item in sqlite_inv:
            mod_num = item['model_number']
            ser_num = item['serial_number']
            existing_item = InventoryItem.objects.filter(model_number=mod_num, serial_number=ser_num).first()
            if existing_item:
                print(f"  [Inventory] Item {item['item_type']} ({ser_num}) already exists (id {existing_item.id})")
            else:
                target_office = org_map.get(item['office_location_id'])

                # Find assigned profiles in SQLite
                cur.execute(
                    "SELECT employeeprofile_id FROM api_inventoryitem_assigned_to WHERE inventoryitem_id = ?",
                    (item['id'],)
                )
                assigned_ids = [row['employeeprofile_id'] for row in cur.fetchall()]

                if dry_run:
                    print(f"  [Inventory] Would create item {item['item_type']} (Model: {mod_num}, Serial: {ser_num})")
                else:
                    new_item = InventoryItem.objects.create(
                        purchase_date=item['purchase_date'],
                        office_location=target_office,
                        item_type=item['item_type'],
                        charger_status=item.get('charger_status') or '',
                        amount=item['amount'],
                        model_number=mod_num,
                        serial_number=ser_num,
                    )
                    if item.get('created_at'):
                        InventoryItem.objects.filter(id=new_item.id).update(created_at=item['created_at'])
                    for aid in assigned_ids:
                        assigned_prof = profile_map.get(aid)
                        if assigned_prof:
                            new_item.assigned_to.add(assigned_prof)
                    print(f"  [Inventory] Created item {item['item_type']} ({ser_num}) (id {new_item.id})")

        # 7. Employee Management Events
        print("\n7. Syncing Employee Management Events...")
        cur.execute("SELECT * FROM api_employeemanagementevent")
        sqlite_events = cur.fetchall()

        for ev in sqlite_events:
            emp_ident = ev['employee_identifier']
            action = ev['action']
            created_at = ev['created_at']

            existing_event = EmployeeManagementEvent.objects.filter(
                employee_identifier=emp_ident,
                action=action,
            ).first()

            if existing_event:
                print(f"  [Event] Event {emp_ident} ({action}) already exists")
            else:
                target_emp = profile_map.get(ev.get('employee_id'))
                target_performer = user_map.get(ev.get('performed_by_id')) or admin_user

                if dry_run:
                    print(f"  [Event] Would create event {emp_ident} ({action})")
                else:
                    new_ev = EmployeeManagementEvent.objects.create(
                        employee=target_emp,
                        employee_identifier=emp_ident,
                        employee_name=ev['employee_name'],
                        action=action,
                        performed_by=target_performer,
                        performed_by_employee_id=ev.get('performed_by_employee_id') or '',
                        performed_by_name=ev.get('performed_by_name') or 'admin',
                    )
                    if created_at:
                        EmployeeManagementEvent.objects.filter(id=new_ev.id).update(created_at=created_at)
                    print(f"  [Event] Created event {emp_ident} ({action}) (id {new_ev.id})")

        if dry_run:
            print("\n[DRY RUN COMPLETE] No changes were written to the Supabase database.")
            # Rollback transaction so nothing is committed in dry run mode
            transaction.set_rollback(True)
        else:
            print("\n[MIGRATION SUCCESSFUL] All records committed to Supabase!")

    conn.close()


if __name__ == '__main__':
    dry_run = '--execute' not in sys.argv
    run_migration(dry_run=dry_run)
