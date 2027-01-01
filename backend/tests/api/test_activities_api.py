"""BE-20: activities through the API."""

from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.api.test_deals_api import contact, create, organization, post
from tests.helpers import TODAY

YESTERDAY = (TODAY - timedelta(days=1)).isoformat()
TOMORROW = (TODAY + timedelta(days=1)).isoformat()


def note(client: TestClient, **values: Any) -> dict[str, Any]:
    body = {"type": "note", "description": "Met at the trade fair.", **values}
    return post(client, "/api/activities", body)


def refused_fields(client: TestClient, **values: Any) -> set[str]:
    body = {"type": "note", "description": "Met at the trade fair.", **values}
    response = client.post("/api/activities", json=body)
    assert response.status_code == 400, response.text
    return set(response.json()["fields"])


def timeline(client: TestClient, record_type: str, record_id: int) -> list[dict[str, Any]]:
    response = client.get(
        "/api/activities", params={"record_type": record_type, "record_id": record_id}
    )
    assert response.status_code == 200, response.text
    entries: list[dict[str, Any]] = response.json()
    return entries


def test_be20_a_new_note_takes_the_time_and_the_salesperson_from_the_app(
    client: TestClient,
) -> None:
    organization_id = organization(client)

    added = note(client, organization_id=organization_id, salesperson_name="  ")

    assert added["salesperson_name"] == client.get("/api/settings").json()["salesperson_name"]
    assert added["occurred_at"].startswith(f"{TODAY.isoformat()}T12:00:00")
    assert (added["record_type"], added["record_id"]) == ("organization", organization_id)
    assert added["record_name"] == "Northwind Traders"
    assert (added["kind"], added["editable"], added["follow_up_done"]) == ("user", True, False)
    assert timeline(client, "organization", organization_id) == [added]


def test_be20_an_activity_needs_exactly_one_existing_record(client: TestClient) -> None:
    organization_id = organization(client)
    contact_id = contact(client, organization_id)

    assert refused_fields(client) == {"record"}
    assert refused_fields(client, organization_id=organization_id, contact_id=contact_id) == {
        "record"
    }
    assert refused_fields(client, deal_id=9_999) == {"deal_id"}


@pytest.mark.parametrize(
    "values, field",
    [
        ({"description": "   "}, "description"),
        ({"type": "letter"}, "type"),
        ({"type": None}, "type"),
        ({"follow_up_date": YESTERDAY}, "follow_up_date"),
        ({"occurred_at": "2026-06-17T09:00:00"}, "occurred_at"),
    ],
)
def test_be20_values_that_are_not_allowed_are_refused(
    client: TestClient, values: dict[str, Any], field: str
) -> None:
    assert refused_fields(client, organization_id=organization(client), **values) == {field}


@pytest.mark.parametrize(
    "moment",
    [
        "0001-01-01T00:00:00+12:00",
        "0001-01-01T00:00:00Z",
        "9999-12-31T23:59:59Z",
        "9999-12-31T00:00:00-12:00",
    ],
)
def test_be20_a_time_at_the_edge_of_the_calendar_is_refused(
    client: TestClient, moment: str
) -> None:
    organization_id = organization(client)
    added = note(client, organization_id=organization_id)

    assert refused_fields(client, organization_id=organization_id, occurred_at=moment) == {
        "occurred_at"
    }
    edited = client.patch(f"/api/activities/{added['id']}", json={"occurred_at": moment})
    assert edited.status_code == 400, edited.text
    assert set(edited.json()["fields"]) == {"occurred_at"}
    assert timeline(client, "organization", organization_id) == [added]


def test_be20_editing_changes_only_what_is_sent(client: TestClient) -> None:
    organization_id = organization(client)
    added = note(client, organization_id=organization_id, follow_up_date=TOMORROW)
    path = f"/api/activities/{added['id']}"
    client.post(f"{path}/complete-follow-up")

    edited = client.patch(path, json={"type": "call", "salesperson_name": "Alex Reed"}).json()

    assert edited == {
        **added,
        "type": "call",
        "salesperson_name": "Alex Reed",
        "follow_up_done": True,
    }


def test_be20_a_new_follow_up_date_is_to_be_done_again(client: TestClient) -> None:
    added = note(client, organization_id=organization(client), follow_up_date=TOMORROW)
    path = f"/api/activities/{added['id']}"
    client.post(f"{path}/complete-follow-up")

    edited = client.patch(path, json={"follow_up_date": TODAY.isoformat()}).json()

    assert edited["follow_up_done"] is False
    assert client.patch(path, json={"follow_up_date": None}).json()["follow_up_date"] is None


def test_be20_edits_follow_the_same_rules(client: TestClient) -> None:
    added = note(client, organization_id=organization(client), follow_up_date=TODAY.isoformat())
    path = f"/api/activities/{added['id']}"
    tomorrow_noon = f"{TOMORROW}T12:00:00Z"

    assert client.patch(path, json={"description": ""}).status_code == 400
    assert client.patch(path, json={"type": None}).status_code == 400
    assert client.patch(path, json={"organization_id": 1}).status_code == 400
    refused = client.patch(path, json={"occurred_at": tomorrow_noon})
    assert set(refused.json()["fields"]) == {"follow_up_date"}


def test_be20_entries_written_by_the_app_cannot_be_edited(client: TestClient) -> None:
    deal = create(client)
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation"})
    [entry] = timeline(client, "deal", deal["id"])

    response = client.patch(f"/api/activities/{entry['id']}", json={"description": "Changed"})

    assert (entry["kind"], entry["type"], entry["editable"]) == ("stage_change", None, False)
    assert response.status_code == 409, response.text
    assert timeline(client, "deal", deal["id"]) == [entry]


def test_be20_unknown_records_and_activities_are_not_found(client: TestClient) -> None:
    path = "/api/activities?record_type=contact&record_id=9999"

    assert client.get(path).status_code == 404
    assert client.patch("/api/activities/9999", json={}).status_code == 404
    assert client.post("/api/activities/9999/complete-follow-up").status_code == 404


def test_be20_there_is_no_follow_up_to_complete_without_a_date(client: TestClient) -> None:
    added = note(client, organization_id=organization(client))

    response = client.post(f"/api/activities/{added['id']}/complete-follow-up")

    assert response.status_code == 409, response.text
