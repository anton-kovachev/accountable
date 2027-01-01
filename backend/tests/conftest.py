"""Shared fixtures: a set date, a temporary database, and an API client."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.use_cases.seed_data import seed_if_empty
from accountable.infrastructure.config import Config, load_config
from accountable.infrastructure.database import create_schema, open_database
from accountable.infrastructure.unit_of_work import unit_of_work_factory
from accountable.main import build_app
from tests.helpers import TODAY, clock_on

APP_ORIGIN = "http://localhost:3000"
# The test client's usual host name, "testserver", is one the app refuses.
API_URL = "http://localhost:8000"


@pytest.fixture
def clock() -> Clock:
    return clock_on(TODAY)


@pytest.fixture
def config(tmp_path: Path) -> Config:
    return load_config({"ACCOUNTABLE_DB_PATH": str(tmp_path / "accountable.db")})


@pytest.fixture
def engine(config: Config) -> Iterator[Engine]:
    database = open_database(config.database_path)
    create_schema(database)
    yield database
    database.dispose()


@pytest.fixture
def unit_of_work(engine: Engine, clock: Clock) -> UnitOfWorkFactory:
    """Access to a database that holds the sample data."""
    factory = unit_of_work_factory(engine)
    seed_if_empty(factory, clock)
    return factory


@pytest.fixture
def client(config: Config, clock: Clock) -> Iterator[TestClient]:
    """A client that behaves like the app's own pages."""
    app = build_app(config, clock)
    with TestClient(app, base_url=API_URL, headers={"Origin": APP_ORIGIN}) as test_client:
        yield test_client
