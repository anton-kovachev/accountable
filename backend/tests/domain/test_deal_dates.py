"""BE-04: late, overdue, retention, and reopening around their boundary days."""

from dataclasses import replace
from datetime import UTC, date, datetime, timedelta

import pytest

from accountable.domain.activity import Activity, ActivityKind, ActivityType
from accountable.domain.deal import Deal
from accountable.domain.deal_dates import can_reopen, is_late, is_on_board, is_overdue
from accountable.domain.stage import Stage

TODAY = date(2026, 3, 1)
MOMENT = datetime(2026, 1, 1, tzinfo=UTC)
PERIOD = 30

OPEN_DEAL = Deal(
    sale_name="Scanner rollout",
    organization_id=1,
    main_contact_id=1,
    stage=Stage.PROPOSAL,
    forecast_value_cents=100_00,
    probability=50,
    expected_close_date=TODAY,
    created_at=MOMENT,
    updated_at=MOMENT,
)

FOLLOW_UP = Activity(
    kind=ActivityKind.USER,
    type=ActivityType.CALL,
    salesperson_name="Sam",
    deal_id=1,
    description="Call back.",
    occurred_at=MOMENT,
    follow_up_date=TODAY,
    created_at=MOMENT,
    updated_at=MOMENT,
)


def days_from_today(days: int) -> date:
    return TODAY + timedelta(days=days)


def closed_deal(days_ago: int, stage: Stage = Stage.WON) -> Deal:
    return replace(OPEN_DEAL, stage=stage, actual_close_date=days_from_today(-days_ago))


@pytest.mark.parametrize(("offset", "late"), [(-1, True), (0, False), (1, False)])
def test_late_when_expected_close_date_is_past(offset: int, late: bool) -> None:
    deal = replace(OPEN_DEAL, expected_close_date=days_from_today(offset))

    assert is_late(deal, TODAY) is late


def test_closed_and_cancelled_deals_are_never_late() -> None:
    past = days_from_today(-10)

    assert not is_late(replace(closed_deal(5), expected_close_date=past), TODAY)
    assert not is_late(replace(OPEN_DEAL, expected_close_date=past, cancelled_at=MOMENT), TODAY)


@pytest.mark.parametrize(("offset", "overdue"), [(-1, True), (0, False), (1, False)])
def test_overdue_when_follow_up_date_is_past(offset: int, overdue: bool) -> None:
    activity = replace(FOLLOW_UP, follow_up_date=days_from_today(offset))

    assert is_overdue(activity, TODAY) is overdue


def test_done_and_missing_follow_ups_are_never_overdue() -> None:
    past = days_from_today(-10)

    assert not is_overdue(replace(FOLLOW_UP, follow_up_date=past, follow_up_done=True), TODAY)
    assert not is_overdue(replace(FOLLOW_UP, follow_up_date=None), TODAY)


@pytest.mark.parametrize("stage", [Stage.WON, Stage.LOST])
@pytest.mark.parametrize(("days_ago", "within"), [(29, True), (30, True), (31, False)])
def test_retention_and_reopening_periods(stage: Stage, days_ago: int, within: bool) -> None:
    deal = closed_deal(days_ago, stage)

    assert is_on_board(deal, TODAY, PERIOD) is within
    assert can_reopen(deal, TODAY, PERIOD) is within


def test_open_deals_stay_on_the_board_and_cannot_be_reopened() -> None:
    old = replace(OPEN_DEAL, expected_close_date=days_from_today(-400))

    assert is_on_board(old, TODAY, PERIOD)
    assert not can_reopen(old, TODAY, PERIOD)


@pytest.mark.parametrize("deal", [OPEN_DEAL, closed_deal(0)])
def test_cancelled_deals_are_off_the_board_and_cannot_be_reopened(deal: Deal) -> None:
    cancelled = replace(deal, cancelled_at=MOMENT)

    assert not is_on_board(cancelled, TODAY, PERIOD)
    assert not can_reopen(cancelled, TODAY, PERIOD)
