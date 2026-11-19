from datetime import date
from decimal import Decimal
import re

from django.contrib.auth import get_user_model, password_validation
from django.core.validators import RegexValidator
from django.db import transaction
from rest_framework import serializers

from .models import (
    EmployeeManagementEvent,
    EmployeeProfile,
    InventoryItem,
    OrganizationOption,
)

User = get_user_model()


def calculate_age(date_of_birth):
    today = date.today()
    return today.year - date_of_birth.year - (
        (today.month, today.day) < (date_of_birth.month, date_of_birth.day)
    )


class OrganizationOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganizationOption
        fields = ('id', 'category', 'name')


class InventoryItemSerializer(serializers.ModelSerializer):
    index_no = serializers.IntegerField(source='id', read_only=True)
    item_type = serializers.CharField(max_length=100)
    amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=0,
        required=True,
    )
    office_location_id = serializers.PrimaryKeyRelatedField(
        source='office_location',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.OFFICE_LOCATION,
        ),
    )
    office_location = serializers.CharField(source='office_location.name', read_only=True)
    assigned_employee_ids = serializers.PrimaryKeyRelatedField(
        source='assigned_to',
        queryset=EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ),
        many=True,
        required=False,
        write_only=True,
    )
    assigned_to = serializers.SerializerMethodField()
    created_by_id = serializers.IntegerField(
        source='created_by.id',
        read_only=True,
        allow_null=True,
        default=None,
    )
    created_by_username = serializers.CharField(
        source='created_by.username',
        read_only=True,
        allow_null=True,
        default=None,
    )
    created_by_name = serializers.SerializerMethodField()

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        full_name = obj.created_by.get_full_name().strip()
        return full_name if full_name else obj.created_by.username

    class Meta:
        model = InventoryItem
        fields = (
            'id',
            'index_no',
            'purchase_date',
            'office_location_id',
            'office_location',
            'item_type',
            'charger_status',
            'amount',
            'model_number',
            'serial_number',
            'assigned_employee_ids',
            'assigned_to',
            'created_by_id',
            'created_by_username',
            'created_by_name',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'index_no',
            'created_by_id',
            'created_by_username',
            'created_by_name',
            'created_at',
            'updated_at',
        )

    def validate_purchase_date(self, value):
        if value > date.today():
            raise serializers.ValidationError('Date of purchase cannot be in the future.')
        return value

    def validate_item_type(self, value):
        value = ' '.join(value.split())
        option = OrganizationOption.objects.filter(
            category=OrganizationOption.Category.ITEM_TYPE,
            name__iexact=value,
        ).first()
        if not option:
            raise serializers.ValidationError('Choose an item type from the available options.')
        return option.name

    def get_assigned_to(self, item):
        return [
            {
                'id': employee.id,
                'employee_id': employee.employee_id,
                'full_name': employee.full_name,
            }
            for employee in item.assigned_to.all()
        ]


class EmployeeManagementEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeManagementEvent
        fields = (
            'id',
            'employee_identifier',
            'employee_name',
            'action',
            'performed_by_employee_id',
            'performed_by_name',
            'created_at',
        )


class EmployeeProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    is_deleted = serializers.SerializerMethodField()
    age = serializers.SerializerMethodField()
    office_location_id = serializers.IntegerField(read_only=True)
    department_id = serializers.IntegerField(read_only=True)
    office_location = serializers.CharField(
        source='office_location.name',
        read_only=True,
        default='',
    )
    department = serializers.CharField(
        source='department.name',
        read_only=True,
        default='',
    )
    created_by_id = serializers.IntegerField(
        source='created_by.id',
        read_only=True,
        allow_null=True,
        default=None,
    )
    created_by_username = serializers.CharField(
        source='created_by.username',
        read_only=True,
        allow_null=True,
        default=None,
    )
    created_by_name = serializers.SerializerMethodField()
    is_leave_authority = serializers.SerializerMethodField()

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        full_name = obj.created_by.get_full_name().strip()
        return full_name if full_name else obj.created_by.username

    def get_is_leave_authority(self, obj):
        try:
            from leavemgmt.models import LeaveAuthorityConfig, LeaveRequest
            from django.db.models import Q
            return bool(
                LeaveAuthorityConfig.objects.filter(
                    Q(recommending_authority=obj)
                    | Q(recommending_authority_2=obj)
                    | Q(approving_authority=obj)
                ).exists()
                or LeaveRequest.objects.filter(
                    Q(recommending_authority=obj)
                    | Q(recommending_authority_2=obj)
                    | Q(approving_authority=obj)
                ).exists()
            )
        except Exception:
            return False

    class Meta:
        model = EmployeeProfile
        fields = (
            'id',
            'employee_id',
            'username',
            'is_active',
            'is_deleted',
            'full_name',
            'designation',
            'office_location',
            'office_location_id',
            'department',
            'department_id',
            'role',
            'can_manage_employee_directory',
            'can_manage_inventory',
            'can_manage_sales',
            'is_leave_authority',
            'date_of_birth',
            'age',
            'phone_number',
            'additional_contact_number',
            'additional_contact_relation',
            'office_phone',
            'personal_email',
            'basic_qualification',
            'qualification_details',
            'address',
            'aadhaar_number',
            'bank_name',
            'account_number',
            'ifsc_code',
            'date_of_joining',
            'date_of_leaving',
            'basic_salary',
            'profile_picture',
            'created_by_id',
            'created_by_username',
            'created_by_name',
            'created_at',
        )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        is_administrator = bool(
            user
            and user.is_authenticated
            and (user.is_staff or user.is_superuser)
        )
        if user and user.is_authenticated and not is_administrator:
            try:
                is_administrator = (
                    user.employee_profile.role == EmployeeProfile.Role.ADMIN
                )
            except EmployeeProfile.DoesNotExist:
                pass
        if not is_administrator:
            for field in ('aadhaar_number', 'bank_name', 'account_number', 'ifsc_code'):
                self.fields.pop(field, None)

    def get_age(self, employee):
        return calculate_age(employee.date_of_birth)

    def get_is_deleted(self, employee):
        return employee.deleted_at is not None


class ManagedEmployeeUpdateSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', max_length=150)
    office_phone = serializers.CharField(
        required=False,
        allow_blank=True,
        validators=[
            RegexValidator(
                regex=r'^\+?[0-9\s().-]{7,20}$',
                message='Enter a valid office phone number.',
            ),
        ],
    )
    office_location_id = serializers.PrimaryKeyRelatedField(
        source='office_location',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.OFFICE_LOCATION,
        ),
        required=False,
        allow_null=True,
    )
    department_id = serializers.PrimaryKeyRelatedField(
        source='department',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.DEPARTMENT,
        ),
        required=False,
        allow_null=True,
    )
    additional_contact_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
        validators=[
            RegexValidator(
                regex=r'^\+?[0-9\s().-]{7,20}$',
                message='Enter a valid additional contact number.',
            ),
        ],
    )
    basic_qualification = serializers.ChoiceField(
        choices=EmployeeProfile.Qualification.choices,
        required=False,
        allow_blank=True,
    )
    qualification_details = serializers.CharField(
        max_length=2000,
        required=False,
        allow_blank=True,
    )
    address = serializers.CharField(max_length=2000, required=False, allow_blank=True)
    aadhaar_number = serializers.CharField(
        max_length=12,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    bank_name = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )
    account_number = serializers.CharField(
        max_length=34,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    ifsc_code = serializers.CharField(
        max_length=11,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    profile_picture = serializers.ImageField(
        required=False,
        allow_empty_file=False,
        allow_null=True,
        max_length=255,
    )

    class Meta:
        model = EmployeeProfile
        fields = (
            'employee_id',
            'username',
            'full_name',
            'designation',
            'office_location_id',
            'department_id',
            'role',
            'can_manage_employee_directory',
            'can_manage_inventory',
            'can_manage_sales',
            'date_of_birth',
            'phone_number',
            'additional_contact_number',
            'additional_contact_relation',
            'office_phone',
            'personal_email',
            'basic_qualification',
            'qualification_details',
            'address',
            'aadhaar_number',
            'bank_name',
            'account_number',
            'ifsc_code',
            'date_of_joining',
            'date_of_leaving',
            'basic_salary',
            'profile_picture',
        )

    def to_internal_value(self, data):
        if hasattr(data, '_mutable'):
            data = data.copy()
        elif isinstance(data, dict):
            data = dict(data)
        for field in (
            'date_of_joining',
            'date_of_leaving',
            'basic_salary',
            'office_location_id',
            'department_id',
            'profile_picture',
        ):
            if field in data and data[field] == '':
                data[field] = None
        return super().to_internal_value(data)

    def validate_basic_salary(self, value):
        if value is not None and value < Decimal('0'):
            raise serializers.ValidationError('Basic salary cannot be negative.')
        return value

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        is_administrator = bool(
            user
            and user.is_authenticated
            and (user.is_staff or user.is_superuser)
        )
        if user and user.is_authenticated and not is_administrator:
            try:
                is_administrator = (
                    user.employee_profile.role == EmployeeProfile.Role.ADMIN
                )
            except EmployeeProfile.DoesNotExist:
                pass
        if not is_administrator:
            self.fields['can_manage_employee_directory'].read_only = True
            self.fields['can_manage_inventory'].read_only = True
            self.fields['can_manage_sales'].read_only = True

    def validate_date_of_birth(self, value):
        if value >= date.today():
            raise serializers.ValidationError('Date of birth must be in the past.')
        return value

    def validate(self, attrs):
        date_of_birth = attrs.get('date_of_birth', self.instance.date_of_birth)
        date_of_joining = attrs.get(
            'date_of_joining',
            self.instance.date_of_joining,
        )
        date_of_leaving = attrs.get(
            'date_of_leaving',
            self.instance.date_of_leaving,
        )
        office_location = attrs.get('office_location', self.instance.office_location)
        department = attrs.get('department', self.instance.department)
        if (office_location is None) != (department is None):
            raise serializers.ValidationError({
                'office_location_id': 'Office location and department must be set together.',
                'department_id': 'Office location and department must be set together.',
            })
        if date_of_joining and date_of_joining < date_of_birth:
            raise serializers.ValidationError({
                'date_of_joining': 'Date of joining cannot be before date of birth.',
            })
        if date_of_leaving and date_of_leaving < date_of_birth:
            raise serializers.ValidationError({
                'date_of_leaving': 'Date of leaving cannot be before date of birth.',
            })
        if date_of_leaving and date_of_joining and date_of_leaving < date_of_joining:
            raise serializers.ValidationError({
                'date_of_leaving': 'Date of leaving cannot be before date of joining.',
            })
        if date_of_leaving and not date_of_joining:
            raise serializers.ValidationError({
                'date_of_joining': 'Date of joining is required when a leaving date is provided.',
            })
        return attrs

    def validate_employee_id(self, value):
        value = value.strip()
        if EmployeeProfile.objects.filter(
            employee_id__iexact=value,
        ).exclude(pk=self.instance.pk).exists():
            raise serializers.ValidationError('This employee ID is already in use.')
        return value

    def validate_username(self, value):
        value = value.strip()
        if User.objects.filter(username__iexact=value).exclude(
            pk=self.instance.user_id,
        ).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate_full_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter the employee’s full name.')
        return value

    def validate_additional_contact_relation(self, value):
        return ' '.join(value.split())

    def validate_aadhaar_number(self, value):
        value = value.replace(' ', '').replace('-', '')
        if value and (len(value) != 12 or not value.isdigit()):
            raise serializers.ValidationError('Enter a valid 12-digit Aadhaar number.')
        return value

    def validate_ifsc_code(self, value):
        value = value.upper()
        if value and not re.fullmatch(r'[A-Z]{4}0[A-Z0-9]{6}', value):
            raise serializers.ValidationError('Enter a valid IFSC code.')
        return value

    def validate_designation(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter a designation.')
        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        username = user_data.get('username')
        if username is not None:
            instance.user.username = username

        full_name = validated_data.get('full_name')
        if full_name is not None:
            first_name, _, last_name = full_name.partition(' ')
            instance.user.first_name = first_name
            instance.user.last_name = last_name

        role = validated_data.get('role')
        if role is not None:
            instance.user.is_staff = role == EmployeeProfile.Role.ADMIN

        if user_data or full_name is not None or role is not None:
            instance.user.save()

        if 'profile_picture' in validated_data and validated_data['profile_picture'] is None:
            if instance.profile_picture:
                instance.profile_picture.delete(save=False)
            validated_data['profile_picture'] = ''

        return super().update(instance, validated_data)


class ManagedEmployeePasswordResetSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError(
                {'confirm_password': 'Passwords do not match.'}
            )
        password_validation.validate_password(
            attrs['password'],
            self.context['employee'].user,
        )
        return attrs

    def save(self):
        employee = self.context['employee']
        employee.user.set_password(self.validated_data['password'])
        employee.user.save(update_fields=['password'])
        return employee.user


class ManagedEmployeeLoginAccessSerializer(serializers.Serializer):
    is_active = serializers.BooleanField()


class EmployeeCreationSerializer(serializers.Serializer):
    employee_id = serializers.CharField(max_length=32)
    username = serializers.CharField(max_length=150)
    full_name = serializers.CharField(max_length=150)
    designation = serializers.CharField(max_length=100)
    office_location_id = serializers.PrimaryKeyRelatedField(
        source='office_location',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.OFFICE_LOCATION,
        ),
        required=False,
        allow_null=True,
    )
    department_id = serializers.PrimaryKeyRelatedField(
        source='department',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.DEPARTMENT,
        ),
        required=False,
        allow_null=True,
    )
    role = serializers.ChoiceField(choices=EmployeeProfile.Role.choices)
    can_manage_employee_directory = serializers.BooleanField(
        required=False,
        default=False,
        write_only=True,
    )
    can_manage_inventory = serializers.BooleanField(
        required=False,
        default=False,
        write_only=True,
    )
    can_manage_sales = serializers.BooleanField(
        required=False,
        default=False,
        write_only=True,
    )
    date_of_birth = serializers.DateField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)
    phone_number = serializers.CharField(
        max_length=20,
        validators=[
            RegexValidator(
                regex=r'^\+?[0-9\s().-]{7,20}$',
                message='Enter a valid phone number.',
            ),
        ],
    )
    additional_contact_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
        validators=[
            RegexValidator(
                regex=r'^\+?[0-9\s().-]{7,20}$',
                message='Enter a valid additional contact number.',
            ),
        ],
    )
    additional_contact_relation = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )
    office_phone = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
        validators=[
            RegexValidator(
                regex=r'^\+?[0-9\s().-]{7,20}$',
                message='Enter a valid office phone number.',
            ),
        ],
    )
    personal_email = serializers.EmailField(
        max_length=254,
        required=False,
        allow_blank=True,
    )
    basic_qualification = serializers.ChoiceField(
        choices=EmployeeProfile.Qualification.choices,
        required=False,
        allow_blank=True,
    )
    qualification_details = serializers.CharField(
        max_length=2000,
        required=False,
        allow_blank=True,
    )
    address = serializers.CharField(max_length=2000, required=False, allow_blank=True)
    aadhaar_number = serializers.CharField(
        max_length=12,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    bank_name = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
    )
    account_number = serializers.CharField(
        max_length=34,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    ifsc_code = serializers.CharField(
        max_length=11,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    date_of_joining = serializers.DateField(required=False, allow_null=True)
    date_of_leaving = serializers.DateField(required=False, allow_null=True)
    basic_salary = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0'),
        required=False,
        allow_null=True,
    )
    profile_picture = serializers.ImageField(
        required=False,
        allow_empty_file=False,
        max_length=255,
    )

    def validate_username(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Enter a username.')
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate_employee_id(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Enter an employee ID.')
        if EmployeeProfile.objects.filter(employee_id__iexact=value).exists():
            raise serializers.ValidationError('This employee ID is already in use.')
        return value

    def validate_full_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter the employee’s full name.')
        return value

    def validate_designation(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter a designation.')
        return value

    def validate_date_of_birth(self, value):
        if value >= date.today():
            raise serializers.ValidationError('Date of birth must be in the past.')
        return value

    def validate_additional_contact_relation(self, value):
        return ' '.join(value.split())

    def validate_aadhaar_number(self, value):
        value = value.replace(' ', '').replace('-', '')
        if value and (len(value) != 12 or not value.isdigit()):
            raise serializers.ValidationError('Enter a valid 12-digit Aadhaar number.')
        return value

    def validate_ifsc_code(self, value):
        value = value.upper()
        if value and not re.fullmatch(r'[A-Z]{4}0[A-Z0-9]{6}', value):
            raise serializers.ValidationError('Enter a valid IFSC code.')
        return value

    def validate_profile_picture(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Image must be 5 MB or smaller.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError(
                {'confirm_password': 'Passwords do not match.'}
            )
        date_of_birth = attrs['date_of_birth']
        date_of_joining = attrs.get('date_of_joining')
        date_of_leaving = attrs.get('date_of_leaving')
        office_location = attrs.get('office_location')
        department = attrs.get('department')
        if (office_location is None) != (department is None):
            raise serializers.ValidationError({
                'office_location_id': 'Office location and department must be set together.',
                'department_id': 'Office location and department must be set together.',
            })
        if date_of_joining and date_of_joining < date_of_birth:
            raise serializers.ValidationError({
                'date_of_joining': 'Date of joining cannot be before date of birth.',
            })
        if date_of_leaving and date_of_leaving < date_of_birth:
            raise serializers.ValidationError({
                'date_of_leaving': 'Date of leaving cannot be before date of birth.',
            })
        if date_of_leaving and date_of_joining and date_of_leaving < date_of_joining:
            raise serializers.ValidationError({
                'date_of_leaving': 'Date of leaving cannot be before date of joining.',
            })
        if date_of_leaving and not date_of_joining:
            raise serializers.ValidationError({
                'date_of_joining': 'Date of joining is required when a leaving date is provided.',
            })
        full_name = attrs.get('full_name', '')
        first_name, _, _ = full_name.partition(' ')
        password_validation.validate_password(
            attrs['password'],
            User(username=attrs.get('username', ''), first_name=first_name),
        )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        profile_picture = validated_data.pop('profile_picture', None)
        username = validated_data.pop('username')
        full_name = validated_data.pop('full_name')
        role = validated_data.pop('role')
        can_manage_employee_directory = validated_data.pop(
            'can_manage_employee_directory',
            False,
        )
        can_manage_inventory = validated_data.pop('can_manage_inventory', False)
        can_manage_sales = validated_data.pop('can_manage_sales', False)
        first_name, _, last_name = full_name.partition(' ')

        user = User.objects.create_user(
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            is_staff=role == EmployeeProfile.Role.ADMIN,
        )
        request = self.context.get('request')
        creator = getattr(request, 'user', None) if request and request.user.is_authenticated else None
        EmployeeProfile.objects.create(
            user=user,
            full_name=full_name,
            role=role,
            can_manage_employee_directory=can_manage_employee_directory,
            can_manage_inventory=can_manage_inventory,
            can_manage_sales=can_manage_sales,
            profile_picture=profile_picture,
            created_by=creator,
            **validated_data,
        )
        return user


class EmployeeRegistrationSerializer(EmployeeCreationSerializer):
    role = serializers.ChoiceField(
        choices=EmployeeProfile.Role.choices,
        default=EmployeeProfile.Role.EMPLOYEE,
    )

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if attrs.get('can_manage_employee_directory'):
            raise serializers.ValidationError({
                'can_manage_employee_directory': (
                    'Only administrators can grant employee management access.'
                ),
            })
        if attrs.get('can_manage_inventory'):
            raise serializers.ValidationError({
                'can_manage_inventory': (
                    'Only administrators can grant inventory management access.'
                ),
            })
        if attrs.get('can_manage_sales'):
            raise serializers.ValidationError({
                'can_manage_sales': 'Only administrators can grant sales management access.',
            })
        if attrs['role'] != EmployeeProfile.Role.EMPLOYEE:
            raise serializers.ValidationError(
                {'role': 'Public registration is only available for employees.'}
            )
        return attrs


class OrganizationOptionCreateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=100)

    class Meta:
        model = OrganizationOption
        fields = ('id', 'category', 'name')
        read_only_fields = ('id',)

    def validate_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter an option name.')
        category = self.initial_data.get('category')
        if category not in OrganizationOption.Category.values:
            raise serializers.ValidationError('Choose a valid option type.')
        if category == OrganizationOption.Category.SALES_PLAN:
            raise serializers.ValidationError(
                'Create sales plans using the sales plan management endpoint.'
            )
        if OrganizationOption.objects.filter(
            category=category,
            name__iexact=value,
        ).exists():
            raise serializers.ValidationError('This option already exists.')
        return value
