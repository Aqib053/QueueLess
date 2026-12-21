"""Guest notifications via the Telegram Bot API."""

import logging
from typing import Any

import httpx

from core.config import settings

logger = logging.getLogger(__name__)

# Serverless friendly: short timeout, no retries (a slow Telegram must not stall requests).
_TIMEOUT_SECONDS = 5.0


def telegram_enabled() -> bool:
    return bool(settings.telegram_bot_token.strip())


def telegram_deep_link(visit_id: object) -> str | None:
    """Link that opens the bot and passes the visit id as the /start payload."""
    username = settings.telegram_bot_username.strip().lstrip("@")
    if not username or not telegram_enabled():
        return None
    return f"https://t.me/{username}?start={visit_id}"


def send_telegram(chat_id: int | None, text: str) -> dict[str, Any]:
    """Send a message. Never raises; returns a small status dict."""
    if chat_id is None:
        return {"status": "skipped", "reason": "not_linked"}
    token = settings.telegram_bot_token.strip()
    if not token:
        logger.info("Telegram not configured; would send to %s: %s", chat_id, text)
        return {"status": "logged"}

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        r = httpx.post(
            url,
            json={"chat_id": chat_id, "text": text, "parse_mode": "HTML"},
            timeout=_TIMEOUT_SECONDS,
        )
    except httpx.RequestError as e:
        logger.warning("Telegram network error: %s", e)
        return {"status": "error", "error": str(e)}
    if r.is_success:
        return {"status": "sent"}
    logger.warning("Telegram HTTP %s: %s", r.status_code, r.text[:300])
    return {"status": "error", "error": f"HTTP {r.status_code}"}
