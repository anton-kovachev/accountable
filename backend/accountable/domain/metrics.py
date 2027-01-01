"""The dashboard's figures. Cancelled deals count in none of them."""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from accountable.domain.deal import Deal
from accountable.domain.money import total_expected_revenue_cents
from accountable.domain.stage import Stage

MONTHS_SHOWN = 12


@dataclass(frozen=True)
class MonthFigures:
    """What was won in a month, named by its first day."""

    month: date
    won_revenue_cents: int
    won_count: int


@dataclass(frozen=True)
class HeadlineFigures:
    """The open pipeline, and what was won this month."""

    open_value_cents: int
    expected_revenue_cents: int
    won_revenue_cents: int
    won_count: int


@dataclass(frozen=True)
class LostFigures:
    """The deals that are Lost now."""

    count: int
    forecast_value_cents: int


def _months_ending(today: date) -> list[date]:
    """The first day of each of the last twelve months, oldest first."""
    this_month = today.year * 12 + today.month - 1
    return [
        date(month // 12, month % 12 + 1, 1)
        for month in range(this_month - MONTHS_SHOWN + 1, this_month + 1)
    ]


def monthly_wins(deals: Sequence[Deal], today: date) -> list[MonthFigures]:
    """Actual value and number of deals won in each month, empty months included."""
    won: dict[date, list[int]] = {month: [] for month in _months_ending(today)}
    for deal in deals:
        closed = deal.actual_close_date
        if deal.cancelled_at is not None or deal.stage is not Stage.WON or closed is None:
            continue
        if (month := closed.replace(day=1)) in won:
            won[month].append(deal.actual_value_cents or 0)
    return [MonthFigures(month, sum(values), len(values)) for month, values in won.items()]


def headline_figures(deals: Sequence[Deal], today: date) -> HeadlineFigures:
    """The four figures at the top of the dashboard."""
    open_deals = [deal for deal in deals if deal.stage.is_open and deal.cancelled_at is None]
    this_month = monthly_wins(deals, today)[-1]
    return HeadlineFigures(
        open_value_cents=sum(deal.forecast_value_cents for deal in open_deals),
        expected_revenue_cents=total_expected_revenue_cents(
            (deal.forecast_value_cents, deal.probability) for deal in open_deals
        ),
        won_revenue_cents=this_month.won_revenue_cents,
        won_count=this_month.won_count,
    )


def lost_figures(deals: Sequence[Deal]) -> LostFigures:
    """The number and forecast value of Lost deals, shown with the funnel."""
    lost = [deal for deal in deals if deal.stage is Stage.LOST and deal.cancelled_at is None]
    return LostFigures(len(lost), sum(deal.forecast_value_cents for deal in lost))
