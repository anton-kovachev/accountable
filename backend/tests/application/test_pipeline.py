"""BE-19: the pipeline board's columns and totals."""

from datetime import timedelta

import pytest
from sqlalchemy import Engine

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import Pipeline, PipelineColumn
from accountable.application.use_cases.deals import cancel_deal, update_deal
from accountable.application.use_cases.pipeline import get_pipeline
from accountable.domain.settings import Settings
from accountable.domain.stage import Stage
from accountable.infrastructure.unit_of_work import unit_of_work_factory
from tests.helpers import TODAY, new_deal


@pytest.fixture
def empty(engine: Engine) -> UnitOfWorkFactory:
    """A database with settings and no records."""
    factory = unit_of_work_factory(engine)
    with factory() as work:
        work.settings.save(
            Settings(
                salesperson_name="Sam Carter",
                closed_deal_retention_days=30,
                deal_reopening_days=60,
            )
        )
        work.commit()
    return factory


def column(board: Pipeline, stage: Stage) -> PipelineColumn:
    [found] = [each for each in board.columns if each.stage is stage]
    return found


def names(board: Pipeline, stage: Stage) -> list[str]:
    return [card.deal.sale_name for card in column(board, stage).cards]


def test_be19_an_empty_board_has_every_stage_and_no_money(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    board = get_pipeline(empty, clock)

    assert [each.stage for each in board.columns] == list(Stage)
    assert (board.open_totals.count, board.open_totals.forecast_value_cents) == (0, 0)
    assert column(board, Stage.WON).actual_value_cents == 0
    assert column(board, Stage.LOST).actual_value_cents is None


def test_be19_column_and_board_totals_add_up_rounded_expected_values(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    for name in ("First", "Second"):
        deal = new_deal(empty, clock, sale_name=name, forecast_value_cents=101).deal
        update_deal(empty, clock, deal.id, {"probability": 50})
    new_deal(empty, clock, sale_name="Early", stage=Stage.NEW, forecast_value_cents=1_000)
    new_deal(
        empty,
        clock,
        sale_name="Sold",
        stage=Stage.WON,
        forecast_value_cents=5_000,
        actual_value_cents=4_500,
    )
    new_deal(empty, clock, sale_name="Gone", stage=Stage.LOST, forecast_value_cents=700)

    board = get_pipeline(empty, clock)

    proposal = column(board, Stage.PROPOSAL).totals
    # Each 50.5 cents rounds up to 51 before the two are added.
    assert (proposal.count, proposal.forecast_value_cents, proposal.expected_revenue_cents) == (
        2,
        202,
        102,
    )
    won = column(board, Stage.WON)
    assert won.totals.forecast_value_cents == 5_000
    assert won.totals.expected_revenue_cents == 5_000
    assert won.actual_value_cents == 4_500
    assert column(board, Stage.LOST).totals.expected_revenue_cents == 0
    totals = board.open_totals
    assert (totals.count, totals.forecast_value_cents, totals.expected_revenue_cents) == (
        3,
        1_202,
        202,
    )


def test_be19_cancelled_and_expired_cards_are_left_out(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    dropped = new_deal(empty, clock, sale_name="Dropped").deal
    cancel_deal(empty, clock, dropped.id)
    for name, days_ago in (("Last day", 30), ("Expired", 31)):
        new_deal(
            empty,
            clock,
            sale_name=name,
            stage=Stage.WON,
            actual_value_cents=100,
            actual_close_date=TODAY - timedelta(days=days_ago),
        )

    board = get_pipeline(empty, clock)

    assert names(board, Stage.PROPOSAL) == []
    assert names(board, Stage.WON) == ["Last day"]
    assert column(board, Stage.WON).actual_value_cents == 100
    assert board.open_totals.count == 0


def test_be19_cards_are_in_their_column_order(empty: UnitOfWorkFactory, clock: Clock) -> None:
    for name in ("First", "Second", "Third"):
        new_deal(empty, clock, sale_name=name)

    board = get_pipeline(empty, clock)

    assert names(board, Stage.PROPOSAL) == ["Third", "Second", "First"]
