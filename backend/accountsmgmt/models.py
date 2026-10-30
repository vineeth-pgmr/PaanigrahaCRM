from django.core.validators import MinValueValidator
from django.db import models

from api.models import EmployeeProfile


class SalesPlan(models.Model):
    name = models.CharField(max_length=100)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        blank=True,
        null=True,
    )
    duration_days = models.PositiveIntegerField(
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

    sale_date = models.DateField()
    receipt_number = models.CharField(max_length=50)
    payor_name = models.CharField(max_length=150)
    client_name = models.CharField(max_length=150)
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
    cre = models.ForeignKey(
        EmployeeProfile,
        on_delete=models.PROTECT,
        related_name='sales_entries',
    )
    payment_status = models.CharField(
        max_length=10,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PAID,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-sale_date', '-pk')

    def __str__(self):
        return f'{self.receipt_number} — {self.client_name}'
