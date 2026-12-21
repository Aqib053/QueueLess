def _venue(client, tables=3, seats=6):
    return client.post(
        "/api/restaurants",
        json={"name": "Floor", "table_count": tables, "seats_per_table": seats},
    ).json()


def test_tables_created_from_counts(client):
    r = _venue(client)
    assert r["seats_per_table"] == 6
    t = client.get(f"/api/tables/{r['id']}").json()
    assert [x["number"] for x in t] == [1, 2, 3]
    assert all(x["seats"] == 6 and x["status"] == "free" for x in t)


def test_seat_auto_assigns_best_fit_table(client):
    r = _venue(client, tables=2, seats=4)
    v = client.post("/api/join", json={"restaurant_id": r["id"], "name": "A", "party_size": 3}).json()
    assert client.post(f"/api/seat/{v['id']}").status_code == 200
    t = client.get(f"/api/tables/{r['id']}").json()
    occupied = [x for x in t if x["status"] == "occupied"]
    assert len(occupied) == 1 and occupied[0]["number"] == 1 and occupied[0]["visit_id"] == v["id"]


def test_toggle_table_status(client):
    r = _venue(client, tables=1)
    t = client.get(f"/api/tables/{r['id']}").json()[0]
    assert client.post(f"/api/tables/{t['id']}/status", json={"status": "occupied"}).json()["status"] == "occupied"
    assert client.post(f"/api/tables/{t['id']}/status", json={"status": "free"}).json()["status"] == "free"
    assert client.post(f"/api/tables/{t['id']}/status", json={"status": "bogus"}).status_code == 422
