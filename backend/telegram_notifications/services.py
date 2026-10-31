import html
import json
import logging
import threading
import urllib.error
import urllib.request

from django.conf import settings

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
