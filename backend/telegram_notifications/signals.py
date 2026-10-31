from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from accountsmgmt.models import SalesEntry
from .services import dispatch_sales_entry_notification


@receiver(post_save, sender=SalesEntry)
def on_sales_entry_saved(sender, instance, created, **kwargs):
    """
    Trigger notification when a new SalesEntry is created.
    Uses transaction.on_commit to ensure the database transaction has succeeded
    before dispatching the notification.
    """
    if created:
        entry_id = instance.pk
        transaction.on_commit(
            lambda: dispatch_sales_entry_notification(entry_id)
        )
