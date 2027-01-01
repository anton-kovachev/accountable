"""BE-17: a foreign or missing Origin is rejected for every kind of change."""

import re

import pytest
from fastapi import FastAPI
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from accountable.infrastructure.config import Config, load_config
from accountable.main import build_app

CHANGE_METHODS = ["POST", "PUT", "PATCH", "DELETE"]


def change_routes(app: FastAPI) -> list[tuple[str, str]]:
    """Every route that changes data, so new endpoints are covered without editing this file."""
    paths = app.openapi()["paths"]
    return [
        (method.upper(), re.sub(r"\{[^}]+\}", "1", path))
        for path, operations in paths.items()
        for method in operations
        if method.upper() in CHANGE_METHODS
    ]


def requests_to_check(app: FastAPI) -> list[tuple[str, str]]:
    return change_routes(app) + [(method, "/api/anything") for method in CHANGE_METHODS]


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Origin": "http://evil.example"},
        {"Origin": "http://localhost:3001"},
        {"Origin": "https://localhost:3000"},
        {"Origin": "null"},
    ],
    ids=["missing", "foreign", "other-port", "other-scheme", "null"],
)
def test_changes_from_elsewhere_are_rejected(client: TestClient, headers: dict[str, str]) -> None:
    del client.headers["Origin"]
    app = client.app
    assert isinstance(app, FastAPI)
    for method, path in requests_to_check(app):
        response = client.request(method, path, headers=headers, json={})

        assert response.status_code == 403, f"{method} {path}"


@pytest.mark.parametrize("origin", ["http://localhost:3000", "http://127.0.0.1:3000"])
def test_changes_from_the_app_are_let_through(client: TestClient, origin: str) -> None:
    response = client.post("/api/anything", headers={"Origin": origin})

    assert response.status_code == 404


def test_reading_needs_no_origin(client: TestClient) -> None:
    del client.headers["Origin"]

    assert client.get("/api/anything").status_code == 404


def test_the_test_address_is_allowed_only_when_configured(config: Config) -> None:
    test_config = load_config(
        {
            "ACCOUNTABLE_DB_PATH": str(config.database_path),
            "ACCOUNTABLE_TEST_ORIGINS": "http://localhost:3100",
        }
    )
    headers = {"Origin": "http://localhost:3100"}

    with TestClient(build_app(test_config)) as allowed, TestClient(build_app(config)) as refused:
        assert allowed.post("/api/anything", headers=headers).status_code == 404
        assert refused.post("/api/anything", headers=headers).status_code == 403


def test_every_route_that_changes_data_is_under_api(client: TestClient) -> None:
    app = client.app
    assert isinstance(app, FastAPI)
    paths = [route.path for route in app.routes if isinstance(route, APIRoute)]

    assert all(path.startswith("/api/") for path in paths)
