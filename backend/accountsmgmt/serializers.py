import calendar
from datetime import date

from rest_framework import serializers

from api.models import EmployeeProfile, OrganizationOption
from .models import SalesEntry, SalesPlan


class SalesPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SalesPlan
        fields = ('id', 'name', 'amount', 'duration_months')
        read_only_fields = ('id',)

    def validate_name(self, value):
        value = ' '.join(value.split())
        if not value:
            raise serializers.ValidationError('Enter a plan name.')
        if SalesPlan.objects.filter(name__iexact=value).exclude(
            pk=getattr(self.instance, 'pk', None),
        ).exists():
            raise serializers.ValidationError('A plan with this name already exists.')
        return value

    def validate(self, attrs):
        amount = attrs.get('amount', getattr(self.instance, 'amount', None))
        duration_months = attrs.get(
            'duration_months',
            getattr(self.instance, 'duration_months', None),
        )
        if amount is None:
            raise serializers.ValidationError({'amount': 'Enter the plan amount.'})
        if duration_months is None or duration_months < 1:
            raise serializers.ValidationError({
                'duration_months': 'Duration must be at least one month.',
            })
        return attrs


class SalesEntrySerializer(serializers.ModelSerializer):
    sl_no = serializers.IntegerField(source='pk', read_only=True)
    date = serializers.DateField(source='sale_date')
    mobile_number = serializers.CharField(max_length=20, allow_blank=False)
    plan_id = serializers.PrimaryKeyRelatedField(
        source='plan',
        queryset=SalesPlan.objects.filter(
            amount__isnull=False,
            duration_months__isnull=False,
        ),
    )
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    office_location_id = serializers.PrimaryKeyRelatedField(
        source='office_location',
        queryset=OrganizationOption.objects.filter(
            category=OrganizationOption.Category.OFFICE_LOCATION,
        ),
        required=True,
    )
    office_location = serializers.CharField(
        source='office_location.name',
        read_only=True,
        allow_null=True,
    )
    plan_expiry_date = serializers.DateField(read_only=True)
    amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )
    amount_received = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    refund_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=0,
    )
    cre_id = serializers.PrimaryKeyRelatedField(
        source='cre',
        queryset=EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ).exclude(
            role=EmployeeProfile.Role.ADMIN,
        ).exclude(
            user__is_staff=True,
        ).exclude(
            user__is_superuser=True,
        ),
    )
    cre_name = serializers.CharField(source='cre.full_name', read_only=True)
    cre_employee_id = serializers.CharField(source='cre.employee_id', read_only=True)
    cre_username = serializers.CharField(
        source='cre.user.username',
        read_only=True,
        allow_null=True,
        default=None,
    )
    assigned_to_id = serializers.PrimaryKeyRelatedField(
        source='assigned_to',
        queryset=EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        ).exclude(
            role=EmployeeProfile.Role.ADMIN,
        ).exclude(
            user__is_staff=True,
        ).exclude(
            user__is_superuser=True,
        ),
        required=False,
        allow_null=True,
    )
    assigned_to_name = serializers.CharField(
        source='assigned_to.full_name',
        read_only=True,
        allow_null=True,
        default=None,
    )
    assigned_to_employee_id = serializers.CharField(
        source='assigned_to.employee_id',
        read_only=True,
        allow_null=True,
        default=None,
    )
    assigned_to_username = serializers.CharField(
        source='assigned_to.user.username',
        read_only=True,
        allow_null=True,
        default=None,
    )
    payment_method_display = serializers.CharField(
        source='payment_method',
        read_only=True,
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

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        full_name = obj.created_by.get_full_name().strip()
        return full_name if full_name else obj.created_by.username

    class Meta:
        model = SalesEntry
        fields = (
            'id',
            'sl_no',
            'date',
            'receipt_number',
            'payor_name',
            'client_name',
            'mobile_number',
            'address',
            'office_location_id',
            'office_location',
            'plan_id',
            'plan_name',
            'plan_expiry_date',
            'amount',
            'amount_received',
            'refund_amount',
            'cre_id',
            'cre_name',
            'cre_employee_id',
            'cre_username',
            'assigned_to_id',
            'assigned_to_name',
            'assigned_to_employee_id',
            'assigned_to_username',
            'payment_status',
            'payment_method',
            'payment_method_display',
            'created_by_id',
            'created_by_username',
            'created_by_name',
            'deleted_at',
            'created_at',
        )
        read_only_fields = (
            'id',
            'cre_username',
            'assigned_to_username',
            'deleted_at',
            'created_at',
            'created_by_id',
            'created_by_username',
            'created_by_name',
        )

    @staticmethod
    def _expiry_date(sale_date, duration_months):
        month_index = sale_date.month - 1 + duration_months
        year = sale_date.year + month_index // 12
        month = month_index % 12 + 1
        day = min(sale_date.day, calendar.monthrange(year, month)[1])
        return date(year, month, day)

    def validate(self, attrs):
        plan = attrs.get('plan', getattr(self.instance, 'plan', None))
        status = attrs.get(
            'payment_status',
            getattr(self.instance, 'payment_status', SalesEntry.PaymentStatus.PAID),
        )
        amount_received = attrs.get(
            'amount_received',
            getattr(self.instance, 'amount_received', None),
        )
        refund_amount = attrs.get(
            'refund_amount',
            getattr(self.instance, 'refund_amount', 0),
        )

        if plan is None or plan.amount is None or plan.duration_months is None:
            if self.instance is None:
                raise serializers.ValidationError({
                    'plan_id': 'Choose a plan with an amount and duration.',
                })
            return attrs

        sale_amount = (
            plan.amount
            if self.instance is None or 'plan' in attrs
            else self.instance.amount
        )
        if status == SalesEntry.PaymentStatus.PAID:
            if amount_received is not None and amount_received != sale_amount:
                raise serializers.ValidationError({
                    'amount_received': 'Paid entries must match the sale amount.',
                })
            amount_received = sale_amount
            if refund_amount:
                raise serializers.ValidationError({
                    'refund_amount': 'Only refund entries can record a refund amount.',
                })
        elif status == SalesEntry.PaymentStatus.UNPAID:
            if amount_received not in (None, 0):
                raise serializers.ValidationError({
                    'amount_received': 'Unpaid entries cannot have an amount received.',
                })
            amount_received = 0
            if refund_amount:
                raise serializers.ValidationError({
                    'refund_amount': 'Unpaid entries cannot have a refund amount.',
                })
        elif status == SalesEntry.PaymentStatus.PARTIAL:
            if amount_received is None or not 0 < amount_received < sale_amount:
                raise serializers.ValidationError({
                    'amount_received': 'Enter an amount greater than zero and less than the sale amount.',
                })
            if refund_amount:
                raise serializers.ValidationError({
                    'refund_amount': 'Only refund entries can record a refund amount.',
                })
        elif status == SalesEntry.PaymentStatus.REFUND:
            if amount_received is None or not 0 < amount_received <= sale_amount:
                raise serializers.ValidationError({
                    'amount_received': 'Enter the amount originally received.',
                })
            if refund_amount <= 0 or refund_amount > amount_received:
                raise serializers.ValidationError({
                    'refund_amount': 'Refund amount must be greater than zero and no more than the amount received.',
                })

        attrs['amount_received'] = amount_received
        attrs['refund_amount'] = refund_amount
        return attrs

    def create(self, validated_data):
        plan = validated_data['plan']
        sale_date = validated_data['sale_date']
        return SalesEntry.objects.create(
            **validated_data,
            amount=plan.amount,
            plan_expiry_date=self._expiry_date(sale_date, plan.duration_months),
        )

    def update(self, instance, validated_data):
        plan = validated_data.get('plan', instance.plan)
        sale_date = validated_data.get('sale_date', instance.sale_date)
        if plan.amount is not None and plan.duration_months is not None:
            if 'plan' in validated_data:
                validated_data['amount'] = plan.amount
            validated_data['plan_expiry_date'] = (
                self._expiry_date(sale_date, plan.duration_months)
            )
        return super().update(instance, validated_data)
