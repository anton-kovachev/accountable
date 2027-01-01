"""BE-06: reset restores the sample data and settings; declining changes nothing."""

from collections.abc import Callable
from dataclasses import replace

import pytest

from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.cli import reset
from accountable.infrastructure.config import Config
from tests.helpers import TODAY, clock_on, stored_data


@pytest.fixture
def changed_data(
    unit_of_work: UnitOfWorkFactory, config: Config, monkeypatch: pytest.MonkeyPatch
) -> UnitOfWorkFactory:
    """A database the salesperson has changed, which the command is pointed at."""
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(config.database_path))
    with unit_of_work() as work:
        settings = work.settings.get()
        assert settings is not None
        work.settings.save(replace(settings, salesperson_name="Jo", deal_reopening_days=5))
        organization = work.organizations.list_all()[0]
        work.organizations.add(replace(organization, name="Added by hand"))
        work.organizations.update(replace(organization, name="Renamed"))
        work.commit()
    return unit_of_work


@pytest.fixture
def seeded_data(unit_of_work: UnitOfWorkFactory) -> object:
    return stored_data(unit_of_work)


def never_ask(question: str) -> str:
    raise AssertionError(f"Asked: {question}")


@pytest.mark.parametrize(
    ("arguments", "ask"),
    [([], lambda _: "y"), ([], lambda _: " YES "), (["--yes"], never_ask)],
)
def test_reset_restores_data_and_default_settings(
    seeded_data: object,
    changed_data: UnitOfWorkFactory,
    arguments: list[str],
    ask: Callable[[str], str],
) -> None:
    assert stored_data(changed_data) != seeded_data

    assert reset.main(arguments, ask=ask, clock=clock_on(TODAY)) == 0

    assert stored_data(changed_data) == seeded_data


def end_of_input(question: str) -> str:
    raise EOFError


@pytest.mark.parametrize("ask", [lambda _: "", lambda _: "n", lambda _: "no", end_of_input])
def test_declining_changes_nothing(
    changed_data: UnitOfWorkFactory,
    ask: Callable[[str], str],
    capsys: pytest.CaptureFixture[str],
) -> None:
    before = stored_data(changed_data)

    assert reset.main([], ask=ask, clock=clock_on(TODAY)) == 0

    assert stored_data(changed_data) == before
    assert "Nothing was changed." in capsys.readouterr().out
