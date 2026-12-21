import os
import tempfile

_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_db.name}"
os.environ["TELEGRAM_BOT_TOKEN"] = "123:TEST"
os.environ["TELEGRAM_BOT_USERNAME"] = "QueueLessTestBot"
os.environ["TELEGRAM_WEBHOOK_SECRET"] = "s3cret"
os.environ["AUTH_DISABLED"] = "true"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from db.base import Base  # noqa: E402
from db.session import engine  # noqa: E402
from main import app  # noqa: E402
from services import notification  # noqa: E402


@pytest.fixture(autouse=True)
def _fresh_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def sent(monkeypatch):
    """Capture Telegram messages instead of calling the network."""
    messages: list[tuple[int, str]] = []

    def fake_post(url, json=None, timeout=None):
        messages.append((json["chat_id"], json["text"]))

        class R:
            is_success = True
            status_code = 200
            text = "{}"

        return R()

    monkeypatch.setattr(notification.httpx, "post", fake_post)
    return messages
