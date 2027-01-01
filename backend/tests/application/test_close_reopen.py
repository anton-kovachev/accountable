"""BE-15 and BE-16: closing and reopening deals."""

from datetime import date, timedelta

import pytest

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import DealView
from accountable.application.use_cases.contacts import retire_contact
from accountable.application.use_cases.move_deal import move_deal
from accountable.application.use_cases.reopen_deal import reopen_deal
from accountable.application.use_cases.settings import update_settings
from accountable.domain.activity import ActivityKind
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.stage import Stage
from tests.helpers import TODAY, clock_on, history_of, new_deal, stored_data, timeline_of

NEXT_MONTH = TODAY + timedelta(days=30)


def won_deal(unit_of_work: UnitOfWorkFactory, clock: Clock) -> DealView:
    deal = new_deal(unit_of_work, clock).deal
    return move_deal(unit_of_work, clock, deal.id, Stage.WON, actual_value_cents=90_000)


@pytest.mark.parametrize(("stage", "value"), [(Stage.WON, 90_000), (Stage.LOST, None)])
def test_be15_closing_sets_the_close_date(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage, value: int | None
) -> None:
    deal = new_deal(unit_of_work, clock).deal

    closed = move_deal(unit_of_work, clock, deal.id, stage, actual_value_cents=value).deal

    assert closed.actual_close_date == TODAY
    assert closed.actual_value_cents == value
    assert closed.probability == (100 if stage is Stage.WON else 0)


def test_be15_an_earlier_close_date_is_kept(unit_of_work: UnitOfWorkFactory, clock: Clock) -> None:
    deal = new_deal(unit_of_work, clock).deal
    yesterday = TODAY - timedelta(days=1)

    closed = move_deal(unit_of_work, clock, deal.id, Stage.LOST, actual_close_date=yesterday)

    assert closed.deal.actual_close_date == yesterday


@pytest.mark.parametrize("stage", [Stage.NEW, Stage.LOST])
def test_be15_a_closed_deal_cannot_move_to_another_column(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage
) -> None:
    deal = won_deal(unit_of_work, clock).deal
    before = stored_data(unit_of_work)

    with pytest.raises(ConflictError):
        move_deal(unit_of_work, clock, deal.id, stage)

    assert stored_data(unit_of_work) == before


@pytest.mark.parametrize("stage", [Stage.WON, Stage.LOST])
def test_be15_a_deal_created_as_closed_has_history_and_no_timeline_entry(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage
) -> None:
    value = 1 if stage is Stage.WON else None

    deal = new_deal(unit_of_work, clock, stage=stage, actual_value_cents=value).deal

    assert deal.actual_close_date == TODAY
    assert [entry.to_stage for entry in history_of(unit_of_work, deal.id)] == [stage]
    assert timeline_of(unit_of_work, deal.id) == []


def test_be16_reopening_clears_the_actual_values_and_is_written_down(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = won_deal(unit_of_work, clock).deal

    reopened = reopen_deal(unit_of_work, clock, deal.id, Stage.PROPOSAL, NEXT_MONTH).deal

    assert (reopened.stage, reopened.probability) == (Stage.PROPOSAL, 50)
    assert reopened.expected_close_date == NEXT_MONTH
    assert reopened.actual_close_date is None
    assert reopened.actual_value_cents is None
    assert history_of(unit_of_work, deal.id)[-1].from_stage is Stage.WON
    entry = timeline_of(unit_of_work, deal.id)[-1]
    assert entry.kind is ActivityKind.REOPENED
    assert entry.description == "Reopened from Won to Proposal"


@pytest.mark.parametrize(("days_later", "allowed"), [(30, True), (31, False)])
def test_be16_reopening_is_allowed_only_within_the_period(
    unit_of_work: UnitOfWorkFactory, clock: Clock, days_later: int, allowed: bool
) -> None:
    deal = won_deal(unit_of_work, clock).deal
    later = clock_on(TODAY + timedelta(days=days_later))

    def reopen() -> None:
        reopen_deal(unit_of_work, later, deal.id, Stage.NEW, later.today())

    if allowed:
        reopen()
    else:
        with pytest.raises(ConflictError):
            reopen()


def test_be16_a_longer_period_in_the_settings_allows_reopening(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = won_deal(unit_of_work, clock).deal
    later = clock_on(TODAY + timedelta(days=31))
    update_settings(unit_of_work, {"deal_reopening_days": 31})

    reopened = reopen_deal(unit_of_work, later, deal.id, Stage.NEW, later.today())

    assert reopened.deal.stage is Stage.NEW


@pytest.mark.parametrize(
    ("stage", "close_date", "field"),
    [
        (Stage.NEW, TODAY - timedelta(days=1), "expected_close_date"),
        (Stage.LOST, NEXT_MONTH, "stage"),
    ],
)
def test_be16_reopening_needs_an_open_stage_and_a_date_from_today(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage, close_date: date, field: str
) -> None:
    deal = won_deal(unit_of_work, clock).deal

    with pytest.raises(InvalidError) as error:
        reopen_deal(unit_of_work, clock, deal.id, stage, close_date)

    assert set(error.value.fields) == {field}


def test_be16_an_open_deal_cannot_be_reopened(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal

    with pytest.raises(ConflictError):
        reopen_deal(unit_of_work, clock, deal.id, Stage.NEW, NEXT_MONTH)


def test_be16_reopening_is_refused_while_the_main_contact_is_retired(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = won_deal(unit_of_work, clock).deal
    retire_contact(unit_of_work, clock, deal.main_contact_id)
    before = stored_data(unit_of_work)

    with pytest.raises(ConflictError, match="retired"):
        reopen_deal(unit_of_work, clock, deal.id, Stage.NEW, NEXT_MONTH)

    assert stored_data(unit_of_work) == before
