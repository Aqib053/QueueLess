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


def test_update_restaurant_settings(client):
    r = client.post("/api/restaurants", json={"name": "Old", "avg_table_time": 45}).json()
    u = client.patch(f"/api/restaurants/{r['id']}", json={"name": "New name", "avg_table_time": 30, "location": "Pune"})
    assert u.status_code == 200
    body = u.json()
    assert body["name"] == "New name" and body["avg_table_time"] == 30 and body["location"] == "Pune"
    # untouched fields survive; bad values rejected
    assert body["table_count"] == r["table_count"]
    assert client.patch(f"/api/restaurants/{r['id']}", json={"avg_table_time": 1}).status_code == 422
