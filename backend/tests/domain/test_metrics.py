"""BE-23: the headline figures and the monthly series."""

from datetime import UTC, date, datetime

from accountable.domain.deal import Deal
from accountable.domain.metrics import headline_figures, lost_figures, monthly_wins
from accountable.domain.stage import Stage

TODAY = date(2026, 6, 17)
CREATED = datetime(2025, 1, 1, tzinfo=UTC)


def deal(
    stage: Stage = Stage.PROPOSAL,
    *,
    value: int = 1_000,
    probability: int = 50,
    closed: date | None = None,
    actual: int | None = None,
    cancelled: bool = False,
) -> Deal:
    return Deal(
        sale_name="Cold store",
        organization_id=1,
        main_contact_id=1,
        stage=stage,
        forecast_value_cents=value,
        probability=probability,
        expected_close_date=TODAY,
        actual_close_date=closed,
        actual_value_cents=actual,
        cancelled_at=CREATED if cancelled else None,
        created_at=CREATED,
        updated_at=CREATED,
    )


def won(closed: date, actual: int, **values: bool) -> Deal:
    return deal(Stage.WON, probability=100, closed=closed, actual=actual, **values)


def test_be23_the_pipeline_figures_cover_open_deals_and_add_rounded_values() -> None:
    deals = [
        deal(value=101),
        deal(value=101),
        deal(Stage.LOST, value=700, probability=0, closed=TODAY),
        won(TODAY, actual=900),
        deal(value=5_000, cancelled=True),
    ]

    figures = headline_figures(deals, TODAY)

    assert (figures.open_value_cents, figures.expected_revenue_cents) == (202, 102)


def test_be23_won_this_month_uses_the_actual_value_and_close_date() -> None:
    deals = [
        won(date(2026, 6, 1), actual=300),
        won(TODAY, actual=400),
        won(date(2026, 5, 31), actual=800),
        won(TODAY, actual=1_600, cancelled=True),
    ]

    figures = headline_figures(deals, TODAY)

    assert (figures.won_revenue_cents, figures.won_count) == (700, 2)


def test_be23_twelve_months_end_with_this_one_and_keep_empty_months() -> None:
    deals = [
        won(date(2025, 6, 30), actual=100),
        won(date(2025, 7, 1), actual=200),
        won(date(2026, 1, 15), actual=300),
        won(date(2026, 1, 31), actual=400),
        deal(Stage.LOST, probability=0, closed=date(2026, 2, 1)),
    ]

    months = monthly_wins(deals, TODAY)

    assert [month.month for month in months] == [
        *(date(2025, number, 1) for number in range(7, 13)),
        *(date(2026, number, 1) for number in range(1, 7)),
    ]
    figures = {m.month.month: (m.won_revenue_cents, m.won_count) for m in months}
    assert figures[7] == (200, 1)
    assert figures[1] == (700, 2)
    assert figures[2] == figures[6] == (0, 0)
    assert sum(month.won_count for month in months) == 3


def test_be23_lost_figures_leave_out_cancelled_deals() -> None:
    deals = [
        deal(Stage.LOST, value=700, closed=TODAY),
        deal(Stage.LOST, value=50, closed=TODAY, cancelled=True),
        deal(),
    ]

    lost = lost_figures(deals)

    assert (lost.count, lost.forecast_value_cents) == (1, 700)
