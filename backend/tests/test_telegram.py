HDR = {"X-Telegram-Bot-Api-Secret-Token": "s3cret"}


def _setup(client):
    r = client.post("/api/restaurants", json={"name": "Test Bistro", "avg_table_time": 40, "table_count": 2}).json()
    v = client.post("/api/join", json={"restaurant_id": r["id"], "name": "Asha", "party_size": 2}).json()
    return r, v


def _update(chat_id, text):
    return {"message": {"chat": {"id": chat_id}, "text": text}}


def test_status_exposes_deep_link_until_linked(client, sent):
    _, v = _setup(client)
    s = client.get(f"/api/status/{v['id']}").json()
    assert s["telegram_link"] == f"https://t.me/QueueLessTestBot?start={v['id']}"
    assert s["restaurant_name"] == "Test Bistro"
    assert s["visit"]["telegram_linked"] is False


def test_webhook_rejects_bad_secret(client, sent):
    r = client.post("/api/telegram/webhook", json=_update(1, "/start x"))
    assert r.status_code == 403


def test_start_links_chat_and_confirms(client, sent):
    _, v = _setup(client)
    r = client.post("/api/telegram/webhook", json=_update(777, f"/start {v['id']}"), headers=HDR)
    assert r.status_code == 200
    assert sent and sent[0][0] == 777 and "#1" in sent[0][1]
    s = client.get(f"/api/status/{v['id']}").json()
    assert s["visit"]["telegram_linked"] is True
    assert s["telegram_link"] is None


def test_table_ready_sends_telegram(client, sent):
    _, v = _setup(client)
    client.post("/api/telegram/webhook", json=_update(777, f"/start {v['id']}"), headers=HDR)
    sent.clear()
    assert client.post(f"/api/notify-ready/{v['id']}").status_code == 200
    assert len(sent) == 1 and "ready" in sent[0][1]


def test_bad_payload_gets_help_message(client, sent):
    client.post("/api/telegram/webhook", json=_update(5, "/start nonsense"), headers=HDR)
    assert sent and "QR" in sent[0][1]
