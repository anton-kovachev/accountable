"""BE-12 and BE-13: deals and settings through the API."""

from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from tests.helpers import TODAY

LATER = (TODAY + timedelta(days=30)).isoformat()
TOMORROW = (TODAY + timedelta(days=1)).isoformat()


def post(client: TestClient, path: str, body: dict[str, Any]) -> dict[str, Any]:
    response = client.post(path, json=body)
    assert response.status_code == 201, response.text
    record: dict[str, Any] = response.json()
    return record


def organization(client: TestClient, name: str = "Northwind Traders") -> int:
    new_id: int = post(client, "/api/organizations", {"name": name})["id"]
    return new_id


def contact(client: TestClient, organization_id: int, first_name: str = "Zelda") -> int:
    body = {
        "first_name": first_name,
        "last_name": "Quorn",
        "email": f"{first_name}.{organization_id}@northwind.example",
        "organization_id": organization_id,
        "status": "qualified",
    }
    new_id: int = post(client, "/api/contacts", body)["id"]
    return new_id


def deal_body(client: TestClient, **values: Any) -> dict[str, Any]:
    body = {
        "sale_name": "Cold store",
        "stage": "proposal",
        "forecast_value_cents": 100_000,
        "expected_close_date": LATER,
        **values,
    }
    if "organization_id" not in body:
        body["organization_id"] = organization(client)
    if "main_contact_id" not in body:
        body["main_contact_id"] = contact(client, body["organization_id"])
    return body


def create(client: TestClient, **values: Any) -> dict[str, Any]:
    return post(client, "/api/deals", deal_body(client, **values))


def refused_fields(client: TestClient, **values: Any) -> set[str]:
    response = client.post("/api/deals", json=deal_body(client, **values))
    assert response.status_code == 400, response.text
    return set(response.json()["fields"])


def sale_names(client: TestClient, **params: Any) -> list[str]:
    response = client.get("/api/deals", params=params)
    assert response.status_code == 200
    return [item["sale_name"] for item in response.json()]


def test_be12_create_takes_the_stage_probability_and_starts_the_history(
    client: TestClient,
) -> None:
    deal = create(client)

    assert deal["probability"] == 50
    assert deal["organization_name"] == "Northwind Traders"
    assert deal["main_contact_name"] == "Zelda Quorn"
    detail = client.get(f"/api/deals/{deal['id']}").json()
    assert [(e["from_stage"], e["to_stage"]) for e in detail["stage_history"]] == [
        (None, "proposal")
    ]


@pytest.mark.parametrize(
    ("values", "fields"),
    [
        ({"probability": 101}, {"probability"}),
        ({"sale_name": "  "}, {"sale_name"}),
        ({"expected_close_date": "soon"}, {"expected_close_date"}),
        ({"stage": "won"}, {"actual_value_cents"}),
        (
            {"stage": "won", "actual_value_cents": 1, "actual_close_date": TOMORROW},
            {"actual_close_date"},
        ),
        ({"stage": "lost", "probability": 40}, {"probability"}),
    ],
)
def test_be12_invalid_values_are_refused_by_field(
    client: TestClient, values: dict[str, Any], fields: set[str]
) -> None:
    assert refused_fields(client, **values) == fields


def test_be12_the_main_contact_must_be_an_active_contact_of_the_organization(
    client: TestClient,
) -> None:
    home = organization(client)
    stranger = contact(client, organization(client, "Elsewhere"))
    gone = contact(client, home, "Gone")
    assert client.post(f"/api/contacts/{gone}/retire").status_code == 200

    for contact_id in (stranger, gone, 9999):
        refused = refused_fields(client, organization_id=home, main_contact_id=contact_id)
        assert refused == {"main_contact_id"}


def test_be13_patch_cannot_change_the_stage(client: TestClient) -> None:
    path = f"/api/deals/{create(client)['id']}"

    response = client.patch(path, json={"stage": "won"})

    assert response.status_code == 400
    assert set(response.json()["fields"]) == {"stage"}
    assert client.get(path).json()["stage"] == "proposal"


def test_be13_a_closed_deal_keeps_its_probability_but_other_details_can_change(
    client: TestClient,
) -> None:
    deal = create(client, stage="won", actual_value_cents=90_000)
    path = f"/api/deals/{deal['id']}"

    refused = client.patch(path, json={"probability": 80})
    changed = client.patch(
        path, json={"probability": 100, "sale_name": "Cold room", "actual_value_cents": 95_000}
    )

    assert refused.status_code == 409
    assert changed.status_code == 200
    assert changed.json()["sale_name"] == "Cold room"
    assert changed.json()["actual_value_cents"] == 95_000


def test_be13_cancel_include_cancelled_and_restore(client: TestClient) -> None:
    deal = create(client, sale_name="Zz cancelled")
    path = f"/api/deals/{deal['id']}"

    cancelled = client.post(f"{path}/cancel")

    assert cancelled.json()["cancelled_at"] is not None
    assert cancelled.json()["stage"] == "proposal"
    assert "Zz cancelled" not in sale_names(client)
    assert "Zz cancelled" in sale_names(client, include_cancelled=True)
    assert client.patch(path, json={"sale_name": "No"}).status_code == 409
    move = client.post(f"{path}/move", json={"stage": "new"})
    assert move.status_code == 409

    restored = client.post(f"{path}/restore")

    assert restored.status_code == 200
    assert restored.json()["cancelled_at"] is None
    assert "Zz cancelled" in sale_names(client)


def test_be13_restoring_with_a_retired_main_contact_needs_a_new_one(client: TestClient) -> None:
    home = organization(client)
    first = contact(client, home)
    second = contact(client, home, "Second")
    stranger = contact(client, organization(client, "Elsewhere"))
    deal = create(client, organization_id=home, main_contact_id=first)
    path = f"/api/deals/{deal['id']}"
    client.post(f"{path}/cancel")
    assert client.post(f"/api/contacts/{first}/retire").status_code == 200

    assert client.post(f"{path}/restore").status_code == 409
    for wrong in (first, stranger):
        response = client.post(f"{path}/restore", json={"main_contact_id": wrong})
        assert response.status_code == 400
        assert set(response.json()["fields"]) == {"main_contact_id"}
    assert client.get(path).json()["cancelled_at"] is not None

    restored = client.post(f"{path}/restore", json={"main_contact_id": second})

    assert restored.status_code == 200
    assert restored.json()["main_contact_id"] == second
    assert restored.json()["cancelled_at"] is None


def test_be13_a_new_contact_is_only_accepted_when_one_is_needed(client: TestClient) -> None:
    home = organization(client)
    other = contact(client, home, "Other")
    path = f"/api/deals/{create(client, organization_id=home)['id']}"
    client.post(f"{path}/cancel")

    response = client.post(f"{path}/restore", json={"main_contact_id": other})

    assert response.status_code == 400


def test_deals_are_searched_by_name_organization_and_contact(client: TestClient) -> None:
    create(client, sale_name="Zz freezer")

    for search in ("zz FREE", "northwind", "zelda qu"):
        assert sale_names(client, search=search) == ["Zz freezer"]
    assert sale_names(client, search="zz", stage="new") == []


def test_a_late_deal_is_marked(client: TestClient) -> None:
    yesterday = (TODAY - timedelta(days=1)).isoformat()

    assert create(client, expected_close_date=yesterday)["is_late"] is True


def test_settings_change_what_can_be_reopened(client: TestClient) -> None:
    closed = (TODAY - timedelta(days=10)).isoformat()
    path = f"/api/deals/{create(client, stage='lost', actual_close_date=closed)['id']}"
    assert client.get(path).json()["can_reopen"] is True

    response = client.patch("/api/settings", json={"deal_reopening_days": 9})

    assert response.json()["deal_reopening_days"] == 9
    assert response.json()["closed_deal_retention_days"] == 30
    assert client.get(path).json()["can_reopen"] is False


@pytest.mark.parametrize(
    "changes",
    [
        {"salesperson_name": " "},
        {"closed_deal_retention_days": 0},
        {"deal_reopening_days": -1},
        {"deal_reopening_days": 1.5},
    ],
)
def test_settings_are_validated(client: TestClient, changes: dict[str, Any]) -> None:
    before = client.get("/api/settings").json()

    response = client.patch("/api/settings", json=changes)

    assert response.status_code == 400
    assert set(response.json()["fields"]) == set(changes)
    assert client.get("/api/settings").json() == before
