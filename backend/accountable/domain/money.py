"""Money is held in whole US cents and worked out with integers only."""

from collections.abc import Iterable


def expected_revenue_cents(forecast_value_cents: int, probability: int) -> int:
    """Forecast value times probability, rounded half up to a whole cent.

    Args:
        forecast_value_cents: Zero or more.
        probability: A whole percentage from 0 to 100.
    """
    return (forecast_value_cents * probability + 50) // 100


def total_expected_revenue_cents(deals: Iterable[tuple[int, int]]) -> int:
    """Add up rounded values, so that column totals always match the board total.

    Args:
        deals: Pairs of forecast value in cents and probability.
    """
    return sum(expected_revenue_cents(value, probability) for value, probability in deals)
