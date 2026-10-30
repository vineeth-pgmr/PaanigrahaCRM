from datetime import timedelta

from rest_framework import serializers

from api.models import EmployeeProfile
from .models import SalesEntry, SalesPlan


class SalesPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SalesPlan
        fields = ('id', 'name', 'amount', 'duration_days')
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
        duration_days = attrs.get(
            'duration_days',
            getattr(self.instance, 'duration_days', None),
        )
        if amount is None:
            raise serializers.ValidationError({'amount': 'Enter the plan amount.'})
        if duration_days is None or duration_days < 1:
            raise serializers.ValidationError({
                'duration_days': 'Duration must be at least one day.',
            })
        return attrs


class SalesEntrySerializer(serializers.ModelSerializer):
    sl_no = serializers.IntegerField(source='pk', read_only=True)
    date = serializers.DateField(source='sale_date')
    plan_id = serializers.PrimaryKeyRelatedField(
        source='plan',
        queryset=SalesPlan.objects.filter(
            amount__isnull=False,
            duration_days__isnull=False,
        ),
    )
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    plan_expiry_date = serializers.DateField(read_only=True)
    amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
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

    class Meta:
        model = SalesEntry
        fields = (
            'id',
            'sl_no',
            'date',
            'receipt_number',
            'payor_name',
            'client_name',
            'plan_id',
            'plan_name',
            'plan_expiry_date',
            'amount',
            'cre_id',
            'cre_name',
            'cre_employee_id',
            'payment_status',
            'created_at',
        )
        read_only_fields = ('id', 'created_at')

    def create(self, validated_data):
        plan = validated_data['plan']
        sale_date = validated_data['sale_date']
        return SalesEntry.objects.create(
            **validated_data,
            amount=plan.amount,
            plan_expiry_date=sale_date + timedelta(days=plan.duration_days),
        )

    def update(self, instance, validated_data):
        plan = validated_data.get('plan', instance.plan)
        sale_date = validated_data.get('sale_date', instance.sale_date)
        validated_data['amount'] = plan.amount
        validated_data['plan_expiry_date'] = (
            sale_date + timedelta(days=plan.duration_days)
        )
        return super().update(instance, validated_data)
