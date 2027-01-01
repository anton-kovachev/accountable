"""BE-08 and BE-09 for contacts."""

from typing import Any

import pytest
from fastapi.testclient import TestClient

PRIYA = {
    "first_name": "Zelda",
    "last_name": "Quorn",
    "email": "zelda@northwind.example",
    "phone": "020 7946 0999",
    "occupation": "Buyer",
    "status": "qualified",
}


def organization_id(client: TestClient, name: str = "Northwind Traders") -> int:
    response = client.post("/api/organizations", json={"name": name})
    assert response.status_code == 201
    new_id: int = response.json()["id"]
    return new_id


def create(client: TestClient, **values: Any) -> dict[str, Any]:
    body = {**PRIYA, **values}
    body.setdefault("organization_id", organization_id(client))
    response = client.post("/api/contacts", json=body)
    assert response.status_code == 201, response.text
    contact: dict[str, Any] = response.json()
    return contact


def emails(client: TestClient, **params: Any) -> list[str]:
    response = client.get("/api/contacts", params=params)
    assert response.status_code == 200
    return [item["email"] for item in response.json()]


def test_be08_create_read_and_update(client: TestClient) -> None:
    contact = create(client)

    assert contact.items() >= PRIYA.items()
    assert contact["organization_name"] == "Northwind Traders"
    path = f"/api/contacts/{contact['id']}"
    assert client.get(path).json() == {**contact, "deals": []}

    # Keeping your own address, in any capitals, is not a duplicate.
    updated = client.patch(path, json={"email": "Zelda@Northwind.example", "phone": ""})

    assert updated.status_code == 200
    assert updated.json()["email"] == "Zelda@Northwind.example"
    assert updated.json()["phone"] is None
    assert client.get(path).json()["occupation"] == "Buyer"


@pytest.mark.parametrize("field", ["first_name", "last_name", "email", "organization_id", "status"])
def test_be08_missing_fields_give_400(client: TestClient, field: str) -> None:
    body = {**PRIYA, "organization_id": organization_id(client)}
    del body[field]

    response = client.post("/api/contacts", json=body)

    assert response.status_code == 400
    assert response.json()["fields"][field]


@pytest.mark.parametrize("email", ["", "   ", "priya", "priya@", "priya@example", "a b@c.com"])
def test_be08_missing_or_invalid_email_gives_400(client: TestClient, email: str) -> None:
    body = {**PRIYA, "email": email, "organization_id": organization_id(client)}

    response = client.post("/api/contacts", json=body)

    assert response.status_code == 400
    assert response.json()["fields"]["email"]


@pytest.mark.parametrize("email", ["zelda@northwind.example", "ZELDA@Northwind.Example "])
def test_be08_duplicate_email_gives_400(client: TestClient, email: str) -> None:
    first = create(client)

    response = client.post(
        "/api/contacts",
        json={**PRIYA, "email": email, "organization_id": first["organization_id"]},
    )

    assert response.status_code == 400
    assert response.json()["fields"]["email"]


def test_be08_a_retired_contact_still_holds_their_email(client: TestClient) -> None:
    first = create(client)
    client.post(f"/api/contacts/{first['id']}/retire")

    response = client.post(
        "/api/contacts",
        json={**PRIYA, "email": "Zelda@NORTHWIND.example", "organization_id": 1},
    )

    assert response.status_code == 400
    assert "retired" in response.json()["fields"]["email"]


def test_be08_update_cannot_take_another_email(client: TestClient) -> None:
    contact = create(client)
    taken = emails(client, search="harbourline")[0]

    response = client.patch(f"/api/contacts/{contact['id']}", json={"email": taken.upper()})

    assert response.status_code == 400
    assert response.json()["fields"]["email"]


@pytest.mark.parametrize("chosen", [999999, -1])
def test_be08_the_organization_must_exist(client: TestClient, chosen: int) -> None:
    response = client.post("/api/contacts", json={**PRIYA, "organization_id": chosen})

    assert response.status_code == 400
    assert response.json()["fields"]["organization_id"]


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/contacts/999999"),
        ("PATCH", "/api/contacts/999999"),
        ("POST", "/api/contacts/999999/retire"),
        ("POST", "/api/contacts/999999/restore"),
    ],
)
def test_be08_missing_records_give_404(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path, json={} if method == "PATCH" else None)

    assert response.status_code == 404


@pytest.mark.parametrize("search", ["zelda", "QUORN", "da Quo", "@northwind.", "northwind trad"])
def test_be09_search_covers_names_email_and_organization(client: TestClient, search: str) -> None:
    create(client)

    assert emails(client, search=search) == [PRIYA["email"]]


def test_be09_status_filter_combines_with_search(client: TestClient) -> None:
    create(client)
    everyone = client.get("/api/contacts").json()

    qualified = client.get("/api/contacts", params={"status": "qualified"}).json()

    assert {c["status"] for c in qualified} == {"qualified"}
    assert len(qualified) == sum(c["status"] == "qualified" for c in everyone)
    assert emails(client, status="qualified", search="zelda") == [PRIYA["email"]]
    assert emails(client, status="customer", search="zelda") == []


def test_be09_an_unknown_status_gives_400(client: TestClient) -> None:
    response = client.get("/api/contacts", params={"status": "maybe"})

    assert response.status_code == 400
    assert response.json()["fields"]["status"]


def test_be09_retired_contacts_are_listed_only_on_request(client: TestClient) -> None:
    contact = create(client)
    client.post(f"/api/contacts/{contact['id']}/retire")
    organization = f"/api/organizations/{contact['organization_id']}"

    assert PRIYA["email"] not in emails(client)
    assert PRIYA["email"] in emails(client, include_retired=True)
    assert client.get(organization).json()["contacts"] == []
    assert client.get(organization, params={"include_retired": True}).json()["contacts"]
