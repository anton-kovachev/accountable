"""BE-03: money is rounded half up, and totals add the rounded values."""

import pytest

from accountable.domain.money import expected_revenue_cents, total_expected_revenue_cents


@pytest.mark.parametrize(
    ("value", "probability", "expected"),
    [
        (333, 50, 167),
        (1, 50, 1),
        (1, 49, 0),
        (250, 1, 3),
        (249, 1, 2),
        (999, 0, 0),
        (999, 100, 999),
        (0, 75, 0),
        (123_456_789_012_345, 33, 40_740_740_374_074),
    ],
)
def test_expected_revenue_rounds_half_up(value: int, probability: int, expected: int) -> None:
    assert expected_revenue_cents(value, probability) == expected


def test_totals_add_rounded_values() -> None:
    # Rounding the unrounded sum of 166.5 + 166.5 would give 333.
    assert total_expected_revenue_cents([(333, 50), (333, 50)]) == 334
    assert total_expected_revenue_cents([]) == 0
