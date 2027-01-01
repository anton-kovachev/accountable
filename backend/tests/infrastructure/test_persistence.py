"""BE-07: data survives closing and reopening the app, and is not seeded twice."""

from dataclasses import replace

from fastapi.testclient import TestClient

from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.infrastructure.config import Config
from accountable.infrastructure.database import open_database
from accountable.infrastructure.unit_of_work import unit_of_work_factory
from accountable.main import build_app
from tests.helpers import TODAY, clock_on, stored_data


def run_app(config: Config) -> None:
    """Start the app and stop it again."""
    with TestClient(build_app(config, clock_on(TODAY))):
        pass


def test_data_survives_a_restart(config: Config) -> None:
    run_app(config)
    engine = open_database(config.database_path)
    unit_of_work = unit_of_work_factory(engine)
    with unit_of_work() as work:
        organization = work.organizations.list_all()[0]
        work.organizations.add(replace(organization, name="Added by hand"))
        work.commit()
    before = stored_data(unit_of_work)
    engine.dispose()

    run_app(config)

    assert stored_data(unit_of_work) == before
    engine.dispose()


def test_changes_without_a_commit_are_discarded(unit_of_work: UnitOfWorkFactory) -> None:
    before = stored_data(unit_of_work)

    with unit_of_work() as work:
        work.activities.delete_all()

    assert stored_data(unit_of_work) == before
