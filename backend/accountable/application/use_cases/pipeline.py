"""The pipeline board: a column of cards for each stage, with totals."""

from collections.abc import Sequence

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import DealView, Pipeline, PipelineColumn, Totals
from accountable.application.use_cases.deal_common import current_settings, views
from accountable.domain.deal_dates import is_on_board
from accountable.domain.money import total_expected_revenue_cents
from accountable.domain.stage import Stage


def _totals(cards: Sequence[DealView]) -> Totals:
    return Totals(
        count=len(cards),
        forecast_value_cents=sum(card.deal.forecast_value_cents for card in cards),
        expected_revenue_cents=total_expected_revenue_cents(
            (card.deal.forecast_value_cents, card.deal.probability) for card in cards
        ),
    )


def get_pipeline(unit_of_work: UnitOfWorkFactory, clock: Clock) -> Pipeline:
    """The board as it looks today.

    Cancelled deals are left out, as are closed deals past the retention period.
    Column totals cover the cards shown; board totals cover the open columns only.
    """
    with unit_of_work() as work:
        today = clock.today()
        retention_days = current_settings(work).closed_deal_retention_days
        on_board = sorted(
            (deal for deal in work.deals.list_all() if is_on_board(deal, today, retention_days)),
            key=lambda deal: (deal.pipeline_position, deal.id),
        )
        cards = views(work, clock, on_board)

    columns = []
    for stage in Stage:
        in_stage = [card for card in cards if card.deal.stage is stage]
        actual = (
            sum(card.deal.actual_value_cents or 0 for card in in_stage)
            if stage is Stage.WON
            else None
        )
        columns.append(
            PipelineColumn(
                stage=stage,
                totals=_totals(in_stage),
                actual_value_cents=actual,
                cards=in_stage,
            )
        )
    return Pipeline(
        columns=columns,
        open_totals=_totals([card for card in cards if card.deal.stage.is_open]),
    )
