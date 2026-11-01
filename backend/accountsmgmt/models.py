from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone

from api.models import EmployeeProfile, OrganizationOption


class SalesPlan(models.Model):
    name = models.CharField(max_length=100)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
    )
    duration_months = models.PositiveIntegerField(
        blank=True,
        null=True,
        validators=[MinValueValidator(1)],
    )

    class Meta:
        ordering = ('name',)

    def __str__(self):
        return self.name


class SalesEntry(models.Model):
    class PaymentStatus(models.TextChoices):
        PAID = 'paid', 'Paid'
        UNPAID = 'unpaid', 'Unpaid'
        PARTIAL = 'partial', 'Partial'
        REFUND = 'refund', 'Refund'

    class PaymentMethod(models.TextChoices):
        UPI = 'upi', 'UPI'
        BANK_TRANSFER = 'bank_transfer', 'Bank Transfer'
        CASH = 'cash', 'Cash'
        CARD = 'card', 'Card'
        CHEQUE = 'cheque', 'Cheque'
        OTHER = 'other', 'Other'

    sale_date = models.DateField()
    receipt_number = models.CharField(max_length=50)
    payor_name = models.CharField(max_length=150)
    client_name = models.CharField(max_length=150)
    mobile_number = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True, default='')
    payment_method = models.CharField(
        max_length=100,
        default='UPI',
        blank=True,
    )
    office_location = models.ForeignKey(
        OrganizationOption,
        on_delete=models.PROTECT,
        related_name='sales_entries',
        blank=True,
        null=True,
        limit_choices_to={'category': OrganizationOption.Category.OFFICE_LOCATION},
    )
    plan = models.ForeignKey(
        SalesPlan,
        on_delete=models.PROTECT,
        related_name='sales_entries',
    )
    plan_expiry_date = models.DateField()
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )
    amount_received = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        blank=True,
        null=True,
        validators=[MinValueValidator(0)],
    )
    refund_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )
    cre = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.PROTECT,
        related_name='sales_entries',
    )
    assigned_to = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_sales_entries',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_sales_entries',
        help_text='User who created this sales entry.',
    )
    payment_status = models.CharField(
        max_length=10,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PAID,
    )
    deleted_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-sale_date', '-pk')

    def __str__(self):
        return f'{self.receipt_number} — {self.client_name}'

    def soft_delete(self):
        if self.deleted_at is None:
            self.deleted_at = timezone.now()
            self.save(update_fields=('deleted_at',))
