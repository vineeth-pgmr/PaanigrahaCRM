from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class OrganizationOption(models.Model):
    class Category(models.TextChoices):
        OFFICE_LOCATION = 'office_location', 'Office location'
        DEPARTMENT = 'department', 'Department'
        ITEM_TYPE = 'item_type', 'Inventory item type'
        SALES_PLAN = 'sales_plan', 'Sales plan'
        PAYMENT_METHOD = 'payment_method', 'Payment method'

    category = models.CharField(max_length=20, choices=Category.choices)
    name = models.CharField(max_length=100)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=('category', 'name'),
                name='unique_organization_option_name',
            ),
        ]
        ordering = ('name',)

    def __str__(self):
        return self.name


class EmployeeProfile(models.Model):
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Administrator'
        MANAGER = 'manager', 'Manager'
        TEAM_LEADER = 'team_leader', 'Team leader'
        EMPLOYEE = 'employee', 'Employee'

    class Qualification(models.TextChoices):
        BELOW_10TH = 'below_10th', 'Below 10th'
        SSLC = 'sslc', 'SSLC'
        PLUS_TWO = 'plus_two', '+2'
        GRADUATE = 'graduate', 'Graduate'
        POST_GRADUATE = 'post_graduate', 'Post Graduate'

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='employee_profile',
    )
    employee_id = models.CharField(max_length=32, unique=True)
    full_name = models.CharField(max_length=150)
    designation = models.CharField(max_length=100)
    office_location = models.ForeignKey(
        OrganizationOption,
        blank=True,
        null=True,
        on_delete=models.PROTECT,
        related_name='office_employees',
        limit_choices_to={'category': OrganizationOption.Category.OFFICE_LOCATION},
    )
    department = models.ForeignKey(
        OrganizationOption,
        blank=True,
        null=True,
        on_delete=models.PROTECT,
        related_name='department_employees',
        limit_choices_to={'category': OrganizationOption.Category.DEPARTMENT},
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.EMPLOYEE)
    can_manage_employee_directory = models.BooleanField(default=False)
    can_manage_inventory = models.BooleanField(default=False)
    can_manage_sales = models.BooleanField(default=False)
    date_of_birth = models.DateField()
    phone_number = models.CharField(max_length=20)
    additional_contact_number = models.CharField(max_length=20, blank=True)
    additional_contact_relation = models.CharField(max_length=100, blank=True)
    office_phone = models.CharField(max_length=20, blank=True)
    personal_email = models.EmailField(max_length=254, blank=True)
    basic_qualification = models.CharField(
        max_length=20,
        choices=Qualification.choices,
        blank=True,
    )
    qualification_details = models.TextField(blank=True, max_length=2000)
    address = models.TextField(blank=True, max_length=2000)
    aadhaar_number = models.CharField(max_length=12, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    account_number = models.CharField(max_length=34, blank=True)
    ifsc_code = models.CharField(max_length=11, blank=True)
    date_of_joining = models.DateField(blank=True, null=True)
    date_of_leaving = models.DateField(blank=True, null=True)
    basic_salary = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True,
        validators=[MinValueValidator(0)],
    )
    deleted_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        blank=True,
        null=True,
        on_delete=models.SET_NULL,
        related_name='created_employee_profiles',
        help_text='User who created this employee profile.',
    )
    created_at = models.DateTimeField(default=timezone.now)
    profile_picture = models.ImageField(
        upload_to='employee_photos/',
        blank=True,
    )

    def __str__(self):
        return self.full_name

    def soft_delete(self):
        self.deleted_at = timezone.now()
        self.user.is_active = False
        self.user.save(update_fields=['is_active'])
        self.save(update_fields=['deleted_at'])

    def restore(self):
        self.deleted_at = None
        self.user.is_active = True
        self.user.save(update_fields=['is_active'])
        self.save(update_fields=['deleted_at'])


class EmployeeManagementEvent(models.Model):
    class Action(models.TextChoices):
        CREATED = 'created', 'Created'
        DISABLED = 'disabled', 'Disabled'
        ENABLED = 'enabled', 'Enabled'
        DELETED = 'deleted', 'Deleted'
        RESTORED = 'restored', 'Restored'

    employee = models.ForeignKey(
        EmployeeProfile,
        blank=True,
        null=True,
        on_delete=models.SET_NULL,
        related_name='management_events',
    )
    employee_identifier = models.CharField(max_length=32)
    employee_name = models.CharField(max_length=150)
    action = models.CharField(max_length=20, choices=Action.choices)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        blank=True,
        null=True,
        on_delete=models.SET_NULL,
        related_name='employee_management_events',
    )
    performed_by_employee_id = models.CharField(max_length=32, blank=True)
    performed_by_name = models.CharField(max_length=150)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at', '-pk')
        indexes = [
            models.Index(fields=('created_at',)),
            models.Index(fields=('action', 'created_at')),
        ]


class LoginSession(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='login_sessions',
    )
    refresh_jti = models.CharField(max_length=255, unique=True)
    login_at = models.DateTimeField(auto_now_add=True)
    logout_at = models.DateTimeField(blank=True, null=True)
    access_expires_at = models.DateTimeField()
    refresh_expires_at = models.DateTimeField()

    class Meta:
        ordering = ('-login_at',)
        indexes = [
            models.Index(fields=('login_at',)),
            models.Index(fields=('user', 'logout_at')),
        ]


class InventoryItem(models.Model):
    class ChargerStatus(models.TextChoices):
        WITH_CHARGER = 'with_charger', 'With charger'
        WITHOUT_CHARGER = 'without_charger', 'Without charger'

    purchase_date = models.DateField()
    office_location = models.ForeignKey(
        OrganizationOption,
        on_delete=models.PROTECT,
        related_name='inventory_items',
        limit_choices_to={'category': OrganizationOption.Category.OFFICE_LOCATION},
    )
    item_type = models.CharField(max_length=100)
    charger_status = models.CharField(
        max_length=20,
        choices=ChargerStatus.choices,
        blank=True,
        default='',
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    model_number = models.CharField(max_length=100)
    serial_number = models.CharField(max_length=100)
    assigned_to = models.ManyToManyField(
        EmployeeProfile,
        blank=True,
        related_name='inventory_items',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        blank=True,
        null=True,
        on_delete=models.SET_NULL,
        related_name='created_inventory_items',
        help_text='User who created this inventory item.',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('id',)

    def __str__(self):
        return f'{self.pk} · {self.get_item_type_display()}'
