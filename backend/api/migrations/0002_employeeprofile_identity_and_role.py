from django.conf import settings
from django.db import migrations, models


def populate_employee_identity(apps, schema_editor):
    EmployeeProfile = apps.get_model('api', 'EmployeeProfile')

    for profile in EmployeeProfile.objects.select_related('user').iterator():
        profile.employee_id = f'EMP-{profile.pk:06d}'
        profile.designation = profile.designation or 'Employee'
        if profile.user.is_superuser or profile.user.is_staff:
            profile.role = 'admin'
        else:
            profile.role = 'employee'
        profile.save(update_fields=('employee_id', 'designation', 'role'))


class Migration(migrations.Migration):
    dependencies = [
        ('api', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='employeeprofile',
            name='employee_id',
            field=models.CharField(max_length=32, null=True),
        ),
        migrations.AddField(
            model_name='employeeprofile',
            name='designation',
            field=models.CharField(default='Employee', max_length=100),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='employeeprofile',
            name='role',
            field=models.CharField(
                choices=[
                    ('admin', 'Administrator'),
                    ('manager', 'Manager'),
                    ('team_leader', 'Team leader'),
                    ('employee', 'Employee'),
                ],
                default='employee',
                max_length=20,
            ),
        ),
        migrations.RunPython(populate_employee_identity, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='employeeprofile',
            name='employee_id',
            field=models.CharField(max_length=32, unique=True),
        ),
    ]
