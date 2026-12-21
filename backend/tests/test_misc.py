from datetime import datetime
from zoneinfo import ZoneInfo

from core.limiter import client_ip
from starlette.requests import Request


def _req(headers):
    return Request({"type": "http", "headers": [(k.encode(), v.encode()) for k, v in headers.items()], "client": ("10.0.0.1", 1)})


def test_client_ip_prefers_forwarded_for():
    assert client_ip(_req({"x-forwarded-for": "203.0.113.5, 10.1.1.1"})) == "203.0.113.5"
    assert client_ip(_req({})) == "10.0.0.1"


def test_health_and_metrics_zone(client):
    assert client.get("/health").json() == {"status": "ok"}
    r = client.post("/api/restaurants", json={"name": "Z"}).json()
    m = client.get(f"/api/metrics/{r['id']}").json()
    assert m["joined_today"] == 0
