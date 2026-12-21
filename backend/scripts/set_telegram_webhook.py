"""Register the Telegram webhook. Run from backend/:

    python scripts/set_telegram_webhook.py https://<your-backend>.vercel.app
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import httpx  # noqa: E402

from core.config import settings  # noqa: E402


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    base = sys.argv[1].rstrip("/")
    if not settings.telegram_bot_token or not settings.telegram_webhook_secret:
        raise SystemExit("Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET first.")
    r = httpx.post(
        f"https://api.telegram.org/bot{settings.telegram_bot_token}/setWebhook",
        json={
            "url": f"{base}/api/telegram/webhook",
            "secret_token": settings.telegram_webhook_secret,
            "allowed_updates": ["message"],
        },
        timeout=15,
    )
    print(r.status_code, r.text)


if __name__ == "__main__":
    main()
