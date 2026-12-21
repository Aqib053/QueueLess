import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from core import auth
from core.config import settings

_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class _FakeJwks:
    def get_signing_key_from_jwt(self, token):
        class K:
            key = _KEY.public_key()

        return K()


def _token(sub: str, exp_in: int = 300) -> dict:
    t = jwt.encode({"sub": sub, "exp": int(time.time()) + exp_in}, _KEY, algorithm="RS256")
    return {"Authorization": f"Bearer {t}"}


@pytest.fixture()
def strict_auth(monkeypatch):
    monkeypatch.setattr(settings, "auth_disabled", False)
    monkeypatch.setattr(settings, "clerk_jwks_url", "https://example.test/jwks.json")
    monkeypatch.setattr(settings, "clerk_issuer", "")
    monkeypatch.setattr(auth, "_jwks_client", lambda url: _FakeJwks())


def _create(client, headers, name="Bistro"):
    return client.post("/api/restaurants", json={"name": name}, headers=headers)


def test_host_routes_require_token(client, strict_auth):
    assert _create(client, {}).status_code == 401
    assert client.get("/api/my-restaurants").status_code == 401
    assert _create(client, {"Authorization": "Bearer junk"}).status_code == 401
    expired = _token("u1", exp_in=-10)
    assert _create(client, expired).status_code == 401


def test_owner_isolation(client, strict_auth):
    alice, bob = _token("alice"), _token("bob")
    r = _create(client, alice).json()
    assert r["id"] in [x["id"] for x in client.get("/api/my-restaurants", headers=alice).json()]
    assert client.get("/api/my-restaurants", headers=bob).json() == []

    v = client.post("/api/join", json={"restaurant_id": r["id"], "name": "G", "party_size": 2}).json()
    # guests stay anonymous
    assert client.get(f"/api/status/{v['id']}").status_code == 200

    # Bob cannot read or act on Alice's venue
    assert client.get(f"/api/queue/{r['id']}", headers=bob).status_code == 404
    assert client.post(f"/api/seat/{v['id']}", headers=bob).status_code == 404
    assert client.post(f"/api/notify-ready/{v['id']}", headers=bob).status_code == 404
    assert client.get(f"/api/queue/{r['id']}").status_code == 401

    # Alice can; audit actor is her verified id, not a spoofable header
    assert client.get(f"/api/queue/{r['id']}", headers=alice).status_code == 200
    assert client.post(f"/api/seat/{v['id']}", headers={**alice, "X-Staff-Actor": "evil"}).status_code == 200
    logs = client.get(f"/api/audit/{r['id']}", headers=alice).json()
    assert logs[0]["actor"] == "alice"


def test_unconfigured_auth_fails_closed(client, monkeypatch):
    monkeypatch.setattr(settings, "auth_disabled", False)
    monkeypatch.setattr(settings, "clerk_jwks_url", "")
    assert _create(client, {}).status_code == 503
