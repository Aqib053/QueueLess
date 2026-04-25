import logging
import re
from typing import Any

import httpx

from core.config import settings

logger = logging.getLogger(__name__)


def _normalize_e164(phone: str) -> str:
    """Normalize to E.164-style +digits for display/logging."""
    p = phone.strip()
    if p.lower().startswith("whatsapp:"):
        p = p.split(":", 1)[1].strip()
    digits = re.sub(r"[^\d+]", "", p)
    if not digits:
        return phone.strip()
    if digits.startswith("+"):
        return digits
    return f"+{digits}"


def _meta_whatsapp_to_digits(e164: str) -> str:
    """Meta Cloud API expects `to` without + prefix (digits only, country code included)."""
    base = _normalize_e164(e164)
    return re.sub(r"\D", "", base)


def _send_whatsapp_cloud(
    *,
    to_digits: str,
    body: str,
    retries: int,
) -> dict[str, Any]:
    token = settings.whatsapp_access_token.strip()
    phone_id = settings.whatsapp_phone_number_id.strip()
    version = settings.whatsapp_api_version.strip().strip("/") or "v21.0"

    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    payload = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to_digits,
        "type": "text",
        "text": {"preview_url": False, "body": body},
    }

    last_err: str | None = None
    for attempt in range(retries + 1):
        try:
            with httpx.Client(timeout=30.0) as client:
                r = client.post(url, json=payload, headers=headers)
            if r.is_success:
                data = r.json()
                msg_id = None
                try:
                    msg_id = data["messages"][0]["id"]
                except (KeyError, IndexError, TypeError):
                    pass
                return {"channel": "whatsapp", "status": "sent", "message_id": msg_id}

            err_body = r.text[:500]
            try:
                j = r.json()
                err_body = str(j.get("error", j))[:500]
            except Exception:
                pass
            last_err = f"HTTP {r.status_code}: {err_body}"
            logger.warning(
                "WhatsApp Cloud API attempt %s failed: %s", attempt + 1, last_err
            )
        except httpx.RequestError as e:
            last_err = str(e)
            logger.warning(
                "WhatsApp Cloud API attempt %s network error: %s", attempt + 1, e
            )

    logger.error("WhatsApp Cloud API failed after retries: %s", last_err)
    return {
        "channel": None,
        "status": "error",
        "error": last_err,
        "message_id": None,
    }


def send_guest_notification(to: str, body: str, retries: int = 2) -> dict[str, Any]:
    """
    Send via **Meta WhatsApp Cloud API** (Graph API).
    Without `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`, messages are logged only.

    Setup: https://developers.facebook.com/docs/whatsapp/cloud-api/get-started
    """
    normalized = _normalize_e164(to)
    token = settings.whatsapp_access_token.strip()
    phone_id = settings.whatsapp_phone_number_id.strip()

    if not token or not phone_id:
        logger.info(
            "Notification (WhatsApp API not configured): to=%s body=%s",
            normalized,
            body,
        )
        return {"channel": None, "status": "logged", "message_id": None}

    to_digits = _meta_whatsapp_to_digits(normalized)
    if len(to_digits) < 8:
        logger.warning("Invalid phone for WhatsApp API: %s", normalized)
        return {"channel": None, "status": "error", "error": "invalid_phone"}

    return _send_whatsapp_cloud(to_digits=to_digits, body=body, retries=retries)
