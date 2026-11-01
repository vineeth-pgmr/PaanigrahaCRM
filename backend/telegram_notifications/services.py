import html
import json
import logging
import threading
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta
from decimal import Decimal

from django.conf import settings
from django.db.models import Q, Sum
from django.utils import timezone

logger = logging.getLogger(__name__)


def format_sales_entry_message(entry) -> str:
    """
    Format a SalesEntry instance into a clean HTML Telegram message.
    """
    client = html.escape(entry.client_name or 'N/A')
    payor = html.escape(entry.payor_name or 'N/A')
    receipt = html.escape(entry.receipt_number or 'N/A')
    sale_date = entry.sale_date.strftime('%d-%m-%Y') if entry.sale_date else 'N/A'
    mobile = html.escape(entry.mobile_number or 'N/A')
    address = html.escape(entry.address.strip() if entry.address else '')

    plan_name = html.escape(entry.plan.name if entry.plan else 'N/A')
    duration = (
        f"{entry.plan.duration_months} month(s)"
        if (entry.plan and entry.plan.duration_months)
        else 'N/A'
    )
    plan_expiry = (
        entry.plan_expiry_date.strftime('%d-%m-%Y')
        if entry.plan_expiry_date
        else 'N/A'
    )

    amount = f"₹{entry.amount:,.2f}" if entry.amount is not None else 'N/A'
    received = (
        f"₹{entry.amount_received:,.2f}"
        if entry.amount_received is not None
        else 'N/A'
    )

    payment_method = html.escape(entry.payment_method or 'N/A')
    payment_status = html.escape(
        entry.get_payment_status_display()
        if hasattr(entry, 'get_payment_status_display')
        else entry.payment_status
    )
    location = html.escape(
        entry.office_location.name if entry.office_location else 'N/A'
    )

    cre_name = ''
    if entry.cre:
        cre_name = (entry.cre.full_name or '').strip()
        if not cre_name and entry.cre.user:
            cre_name = entry.cre.user.get_full_name().strip() or entry.cre.user.username
    if not cre_name:
        cre_name = 'N/A'
    cre_name = html.escape(cre_name)

    cre_id = html.escape(
        entry.cre.employee_id if (entry.cre and entry.cre.employee_id) else ''
    )
    cre_display = f"{cre_name} ({cre_id})" if cre_id else cre_name

    assigned_name = ''
    if entry.assigned_to:
        assigned_name = (entry.assigned_to.full_name or '').strip()
        if not assigned_name and entry.assigned_to.user:
            assigned_name = (
                entry.assigned_to.user.get_full_name().strip()
                or entry.assigned_to.user.username
            )
    assigned_display = ''
    if assigned_name:
        assigned_name = html.escape(assigned_name)
        assigned_id = html.escape(
            entry.assigned_to.employee_id
            if (entry.assigned_to and entry.assigned_to.employee_id)
            else ''
        )
        assigned_display = (
            f"{assigned_name} ({assigned_id})" if assigned_id else assigned_name
        )

    lines = [
        "🎉 <b>New Sales Entry Created!</b>",
        "━━━━━━━━━━━━━━━━━━━━",
        f"🧾 <b>Receipt No:</b> <code>{receipt}</code>",
        f"📅 <b>Sale Date:</b> {sale_date}",
        f"👤 <b>Client:</b> {client}",
        f"💳 <b>Payor:</b> {payor}",
        f"📞 <b>Mobile:</b> {mobile}",
    ]

    if address:
        lines.append(f"🏠 <b>Address:</b> {address}")

    lines.extend([
        f"📍 <b>Office Location:</b> {location}",
        f"📦 <b>Plan:</b> {plan_name} ({duration})",
        f"⏳ <b>Plan Expiry:</b> {plan_expiry}",
        f"💰 <b>Total Amount:</b> {amount}",
        f"💵 <b>Amount Received:</b> {received}",
        f"🏷 <b>Status:</b> {payment_status}",
        f"💳 <b>Payment Method:</b> {payment_method}",
        f"👨‍💼 <b>CRE (Sales Executive):</b> {cre_display}",
    ])

    if assigned_display:
        lines.append(f"🤝 <b>Assigned To:</b> {assigned_display}")

    if getattr(entry, 'created_by', None):
        creator_name = (
            entry.created_by.get_full_name().strip()
            or entry.created_by.username
        )
        lines.append(f"✍️ <b>Created By:</b> {html.escape(creator_name)}")

    return "\n".join(lines)


def send_telegram_message(
    message: str,
    chat_id: str | None = None,
    bot_token: str | None = None,
    timeout: int = 10,
) -> tuple[bool, str]:
    """
    Send an HTML-formatted message via the Telegram Bot API.
    Returns (success, error_message).
    """
    import os
    token = (
        bot_token
        or getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
        or os.environ.get('TELEGRAM_BOT_TOKEN', '')
        or ''
    ).strip()
    target_chat_id = (
        chat_id
        or getattr(settings, 'TELEGRAM_CHAT_ID', '')
        or os.environ.get('TELEGRAM_CHAT_ID', '')
        or ''
    ).strip()

    if not token:
        return False, "TELEGRAM_BOT_TOKEN is not configured."
    if not target_chat_id:
        return False, "TELEGRAM_CHAT_ID is not configured."

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": target_chat_id,
        "text": message,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }

    try:
        data = json.dumps(payload).encode('utf-8')
        request = urllib.request.Request(
            url,
            data=data,
            headers={'Content-Type': 'application/json'},
            method='POST',
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                response_body = response.read().decode('utf-8')
                res_json = json.loads(response_body)
                if res_json.get('ok'):
                    return True, ''
                description = res_json.get('description', 'Unknown Telegram error.')
                return False, description
        except urllib.error.URLError as ssl_err:
            if 'CERTIFICATE_VERIFY_FAILED' in str(ssl_err):
                import ssl
                unverified_context = ssl._create_unverified_context()
                with urllib.request.urlopen(request, timeout=timeout, context=unverified_context) as response:
                    response_body = response.read().decode('utf-8')
                    res_json = json.loads(response_body)
                    if res_json.get('ok'):
                        return True, ''
                    description = res_json.get('description', 'Unknown Telegram error.')
                    return False, description
            raise
    except urllib.error.HTTPError as exc:
        try:
            err_body = exc.read().decode('utf-8')
            err_json = json.loads(err_body)
            err_msg = err_json.get('description', str(exc))
        except Exception:
            err_msg = str(exc)
        logger.error("Telegram API HTTP error: %s", err_msg)
        return False, f"HTTP Error {exc.code}: {err_msg}"
    except urllib.error.URLError as exc:
        logger.error("Telegram connection error: %s", exc)
        return False, f"Connection error: {exc.reason}"
    except Exception as exc:
        logger.exception("Unexpected error sending Telegram message")
        return False, str(exc)


def send_sales_entry_notification(sales_entry_id: int):
    """
    Fetch the sales entry by ID, format the notification, send to Telegram,
    and record a log entry in TelegramNotificationLog.
    """
    import os
    from accountsmgmt.models import SalesEntry
    from .models import TelegramNotificationLog

    enabled = getattr(settings, 'TELEGRAM_NOTIFICATIONS_ENABLED', True)
    target_chat_id = (
        getattr(settings, 'TELEGRAM_CHAT_ID', '')
        or os.environ.get('TELEGRAM_CHAT_ID', '')
        or ''
    ).strip()
    token = (
        getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
        or os.environ.get('TELEGRAM_BOT_TOKEN', '')
        or ''
    ).strip()

    try:
        entry = SalesEntry.objects.select_related(
            'plan',
            'office_location',
            'cre',
            'cre__user',
            'assigned_to',
            'assigned_to__user',
            'created_by',
        ).get(pk=sales_entry_id)
    except SalesEntry.DoesNotExist:
        logger.warning(
            "SalesEntry ID %s does not exist; skipping Telegram notification.",
            sales_entry_id,
        )
        return

    message = format_sales_entry_message(entry)

    if not enabled:
        TelegramNotificationLog.objects.create(
            sales_entry=entry,
            chat_id=target_chat_id,
            message_text=message,
            status=TelegramNotificationLog.Status.SKIPPED,
            error_message="Telegram notifications are disabled in settings (TELEGRAM_NOTIFICATIONS_ENABLED=False).",
        )
        return

    if not token or not target_chat_id:
        TelegramNotificationLog.objects.create(
            sales_entry=entry,
            chat_id=target_chat_id,
            message_text=message,
            status=TelegramNotificationLog.Status.SKIPPED,
            error_message="Telegram notifications skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured.",
        )
        return

    success, error_message = send_telegram_message(
        message,
        chat_id=target_chat_id,
        bot_token=token,
    )

    TelegramNotificationLog.objects.create(
        sales_entry=entry,
        chat_id=target_chat_id,
        message_text=message,
        status=(
            TelegramNotificationLog.Status.SUCCESS
            if success
            else TelegramNotificationLog.Status.FAILED
        ),
        error_message=error_message,
    )


def dispatch_sales_entry_notification(sales_entry_id: int, async_mode: bool = True):
    """
    Dispatch the notification. When async_mode=True (default), sends in a background
    thread so the client HTTP response is instantaneous.
    """
    if async_mode:
        thread = threading.Thread(
            target=send_sales_entry_notification,
            args=(sales_entry_id,),
            daemon=True,
            name=f"telegram-notify-{sales_entry_id}",
        )
        thread.start()
    else:
        send_sales_entry_notification(sales_entry_id)


def get_current_ist_date() -> date:
    """Return the current date in Indian Standard Time (UTC+5:30)."""
    now_utc = timezone.now()
    now_ist = now_utc + timedelta(hours=5, minutes=30)
    return now_ist.date()


def compute_office_sales_stats(queryset) -> dict:
    """Aggregate statistics for a queryset of sales entries."""
    count = queryset.count()
    aggregates = queryset.aggregate(
        total_amount=Sum('amount'),
        total_received=Sum('amount_received'),
        total_refund=Sum('refund_amount'),
    )
    total_sales = aggregates['total_amount'] or Decimal('0.00')
    total_received = aggregates['total_received'] or Decimal('0.00')
    total_refund = aggregates['total_refund'] or Decimal('0.00')
    balance_due = max(Decimal('0.00'), total_sales - total_received)

    paid_count = queryset.filter(payment_status='paid').count()
    partial_count = queryset.filter(payment_status='partial').count()
    unpaid_count = queryset.filter(payment_status='unpaid').count()
    refund_count = queryset.filter(payment_status='refund').count()

    return {
        'count': count,
        'total_sales': total_sales,
        'total_received': total_received,
        'total_refund': total_refund,
        'balance_due': balance_due,
        'paid_count': paid_count,
        'partial_count': partial_count,
        'unpaid_count': unpaid_count,
        'refund_count': refund_count,
    }


def build_daily_sales_summary_message(target_date: date | None = None) -> str:
    """
    Format a daily sales summary message for Kozhikode & Vatakara offices.
    """
    from accountsmgmt.models import SalesEntry

    if target_date is None:
        target_date = get_current_ist_date()
    elif isinstance(target_date, str):
        target_date = date.fromisoformat(target_date)

    # Filter active entries for target_date
    base_qs = SalesEntry.objects.filter(
        deleted_at__isnull=True,
        sale_date=target_date,
    )

    kozhikode_qs = base_qs.filter(
        Q(office_location__name__icontains='kozhikode')
        | Q(office_location__name__icontains='calicut')
    )
    vatakara_qs = base_qs.filter(
        Q(office_location__name__icontains='vatakara')
        | Q(office_location__name__icontains='badagara')
    )

    kozhikode_stats = compute_office_sales_stats(kozhikode_qs)
    vatakara_stats = compute_office_sales_stats(vatakara_qs)
    grand_total_stats = compute_office_sales_stats(base_qs)

    formatted_date = target_date.strftime('%d-%m-%Y')

    lines = [
        f"📊 <b>Daily Sales Summary — {formatted_date} (7:00 PM)</b>",
        "━━━━━━━━━━━━━━━━━━━━",
        "",
        "📍 <b>KOZHIKODE OFFICE</b>",
        f"• Total Sales Count: <b>{kozhikode_stats['count']}</b>",
        f"• Total Sales Value: <b>₹{kozhikode_stats['total_sales']:,.2f}</b>",
        f"• Amount Received: <b>₹{kozhikode_stats['total_received']:,.2f}</b>",
    ]
    if kozhikode_stats['balance_due'] > 0:
        lines.append(f"• Balance Due: <b>₹{kozhikode_stats['balance_due']:,.2f}</b>")
    if kozhikode_stats['count'] > 0:
        lines.append(
            f"• Status: {kozhikode_stats['paid_count']} Paid | "
            f"{kozhikode_stats['partial_count']} Partial | "
            f"{kozhikode_stats['unpaid_count']} Unpaid"
        )
    if kozhikode_stats['total_refund'] > 0:
        lines.append(f"• Refunds: ₹{kozhikode_stats['total_refund']:,.2f}")

    lines.extend([
        "",
        "📍 <b>VATAKARA OFFICE</b>",
        f"• Total Sales Count: <b>{vatakara_stats['count']}</b>",
        f"• Total Sales Value: <b>₹{vatakara_stats['total_sales']:,.2f}</b>",
        f"• Amount Received: <b>₹{vatakara_stats['total_received']:,.2f}</b>",
    ])
    if vatakara_stats['balance_due'] > 0:
        lines.append(f"• Balance Due: <b>₹{vatakara_stats['balance_due']:,.2f}</b>")
    if vatakara_stats['count'] > 0:
        lines.append(
            f"• Status: {vatakara_stats['paid_count']} Paid | "
            f"{vatakara_stats['partial_count']} Partial | "
            f"{vatakara_stats['unpaid_count']} Unpaid"
        )
    if vatakara_stats['total_refund'] > 0:
        lines.append(f"• Refunds: ₹{vatakara_stats['total_refund']:,.2f}")

    lines.extend([
        "",
        "━━━━━━━━━━━━━━━━━━━━",
        "🏆 <b>COMBINED TOTAL</b>",
        f"• Total Sales Count: <b>{grand_total_stats['count']}</b>",
        f"• Total Sales Value: <b>₹{grand_total_stats['total_sales']:,.2f}</b>",
        f"• Total Received: <b>₹{grand_total_stats['total_received']:,.2f}</b>",
    ])
    if grand_total_stats['balance_due'] > 0:
        lines.append(f"• Total Balance Due: <b>₹{grand_total_stats['balance_due']:,.2f}</b>")
    if grand_total_stats['total_refund'] > 0:
        lines.append(f"• Total Refunds: ₹{grand_total_stats['total_refund']:,.2f}")

    return "\n".join(lines)


def send_daily_sales_summary(
    target_date: date | str | None = None,
    chat_id: str | None = None,
    bot_token: str | None = None,
) -> tuple[bool, str]:
    """
    Generate and send the daily sales summary for Kozhikode & Vatakara offices.
    Logs result in TelegramNotificationLog.
    """
    import os
    from .models import TelegramNotificationLog

    if target_date is None:
        target_date = get_current_ist_date()
    elif isinstance(target_date, str):
        target_date = date.fromisoformat(target_date)

    message = build_daily_sales_summary_message(target_date)

    enabled = getattr(settings, 'TELEGRAM_NOTIFICATIONS_ENABLED', True)
    destination_chat_id = (
        chat_id
        or getattr(settings, 'TELEGRAM_CHAT_ID', '')
        or os.environ.get('TELEGRAM_CHAT_ID', '')
        or ''
    ).strip()
    token = (
        bot_token
        or getattr(settings, 'TELEGRAM_BOT_TOKEN', '')
        or os.environ.get('TELEGRAM_BOT_TOKEN', '')
        or ''
    ).strip()

    if not enabled:
        TelegramNotificationLog.objects.create(
            sales_entry=None,
            chat_id=destination_chat_id,
            message_text=message,
            status=TelegramNotificationLog.Status.SKIPPED,
            error_message="Telegram notifications are disabled in settings.",
        )
        return False, "Telegram notifications are disabled in settings."

    if not token or not destination_chat_id:
        TelegramNotificationLog.objects.create(
            sales_entry=None,
            chat_id=destination_chat_id,
            message_text=message,
            status=TelegramNotificationLog.Status.SKIPPED,
            error_message="TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured.",
        )
        return False, "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured."

    success, error = send_telegram_message(
        message=message,
        chat_id=destination_chat_id,
        bot_token=token,
    )

    TelegramNotificationLog.objects.create(
        sales_entry=None,
        chat_id=destination_chat_id,
        message_text=message,
        status=(
            TelegramNotificationLog.Status.SUCCESS
            if success
            else TelegramNotificationLog.Status.FAILED
        ),
        error_message=error,
    )

    return success, error
