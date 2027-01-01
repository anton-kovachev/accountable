"""BE-08 and BE-09 for organizations."""

from typing import Any

import pytest
from fastapi.testclient import TestClient

FULL = {
    "name": "Northwind Traders",
    "address": "1 Mill Lane, Leeds",
    "business_type": "Cooperative",
    "website": "https://northwind.example",
    "industry": "Food wholesale",
    "notes": "Met at the trade fair.",
    "average_revenue_5y_cents": 250_000_000,
    "average_employee_count_5y": 42,
}


def names(response: Any) -> list[str]:
    assert response.status_code == 200
    return [item["name"] for item in response.json()]


def create(client: TestClient, **values: Any) -> dict[str, Any]:
    response = client.post("/api/organizations", json={"name": "Northwind Traders", **values})
    assert response.status_code == 201, response.text
    body: dict[str, Any] = response.json()
    return body


def test_be08_create_read_and_update(client: TestClient) -> None:
    created = client.post("/api/organizations", json=FULL)

    assert created.status_code == 201
    organization = created.json()
    assert organization.items() >= FULL.items()
    assert organization["retired_at"] is None
    path = f"/api/organizations/{organization['id']}"
    assert client.get(path).json() == {**organization, "contacts": [], "deals": []}

    updated = client.patch(path, json={"name": "  Northwind Foods ", "notes": "   "})

    assert updated.status_code == 200
    expected = {**FULL, "name": "Northwind Foods", "notes": None}
    assert updated.json().items() >= expected.items()
    assert client.get(path).json()["name"] == "Northwind Foods"


def test_be08_detail_lists_linked_records(client: TestClient) -> None:
    organization = client.get("/api/organizations", params={"search": "harbourline"}).json()[0]

    detail = client.get(f"/api/organizations/{organization['id']}").json()

    assert len(detail["contacts"]) == 2
    assert {c["organization_name"] for c in detail["contacts"]} == {organization["name"]}
    assert detail["deals"]
    assert {d["organization_id"] for d in detail["deals"]} == {organization["id"]}


@pytest.mark.parametrize(
    ("body", "field"),
    [
        ({}, "name"),
        ({"name": "   "}, "name"),
        ({"name": None}, "name"),
        ({"name": "A", "average_employee_count_5y": -1}, "average_employee_count_5y"),
        ({"name": "A", "average_revenue_5y_cents": 1.5}, "average_revenue_5y_cents"),
        ({"name": "A", "average_revenue_5y_cents": 10**30}, "average_revenue_5y_cents"),
        ({"name": "A", "retired_at": "2026-01-01T00:00:00Z"}, "retired_at"),
    ],
)
def test_be08_invalid_values_give_400_with_the_field(
    client: TestClient, body: dict[str, Any], field: str
) -> None:
    response = client.post("/api/organizations", json=body)

    assert response.status_code == 400
    assert response.json()["fields"][field]


@pytest.mark.parametrize("name", ["", None])
def test_be08_update_cannot_remove_the_name(client: TestClient, name: str | None) -> None:
    organization = create(client)
    path = f"/api/organizations/{organization['id']}"

    response = client.patch(path, json={"name": name})

    assert response.status_code == 400
    assert response.json()["fields"]["name"]
    assert client.get(path).json()["name"] == "Northwind Traders"


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/organizations/999999"),
        ("PATCH", "/api/organizations/999999"),
        ("POST", "/api/organizations/999999/retire"),
        ("POST", "/api/organizations/999999/restore"),
    ],
)
def test_be08_missing_records_give_404(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path, json={} if method == "PATCH" else None)

    assert response.status_code == 404
    assert response.json()["detail"]


@pytest.mark.parametrize("search", ["NORTHWIND", "food whole", "cooperat"])
def test_be09_search_covers_name_industry_and_business_type(
    client: TestClient, search: str
) -> None:
    client.post("/api/organizations", json=FULL)

    found = names(client.get("/api/organizations", params={"search": search}))

    assert "Northwind Traders" in found
    assert len(found) < len(names(client.get("/api/organizations")))


def test_be09_search_ignores_other_fields(client: TestClient) -> None:
    client.post("/api/organizations", json=FULL)

    assert names(client.get("/api/organizations", params={"search": "Mill Lane"})) == []


def test_be09_retired_organizations_are_listed_only_on_request(client: TestClient) -> None:
    organization = create(client)
    assert client.post(f"/api/organizations/{organization['id']}/retire").status_code == 200

    assert "Northwind Traders" not in names(client.get("/api/organizations"))
    assert "Northwind Traders" in names(
        client.get("/api/organizations", params={"include_retired": True})
    )
