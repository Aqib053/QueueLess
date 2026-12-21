import logging
import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from core.config import settings
from db.session import get_db
from services import notification, queue_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/telegram", tags=["telegram"])


@router.post("/webhook")
async def telegram_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Telegram sends updates here. A guest taps the deep link
    `t.me/<bot>?start=<visit_id>`, which arrives as the text `/start <visit_id>`.
    """
    expected = settings.telegram_webhook_secret.strip()
    got = request.headers.get("x-telegram-bot-api-secret-token", "")
    if not expected or not secrets.compare_digest(expected, got):
        raise HTTPException(status_code=403, detail="Forbidden")

    update = await request.json()
    message = update.get("message") or {}
    chat_id = (message.get("chat") or {}).get("id")
    text = (message.get("text") or "").strip()
    if chat_id is None:
        return {"ok": True}

    if text.startswith("/start"):
        parts = text.split(maxsplit=1)
        payload = parts[1].strip() if len(parts) > 1 else ""
        try:
            visit_id = uuid.UUID(payload)
        except ValueError:
            notification.send_telegram(
                chat_id,
                "👋 Hi! Join a restaurant's waitlist by scanning its QR code, "
                "then tap <b>Get Telegram alerts</b> on your status page.",
            )
            return {"ok": True}
        visit = queue_service.link_telegram(db, visit_id, chat_id)
        db.commit()
        if visit is None:
            notification.send_telegram(
                chat_id,
                "That waitlist entry is no longer active. Please rejoin via the QR code.",
            )
    return {"ok": True}
