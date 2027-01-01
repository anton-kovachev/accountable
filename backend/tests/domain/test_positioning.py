"""BE-18: where a card goes in its column."""

import pytest

from accountable.domain.errors import InvalidError
from accountable.domain.positioning import TOP, BeforeDeal, place


@pytest.mark.parametrize(
    ("before", "order"),
    [
        (TOP, [9, 1, 2, 3]),
        (None, [1, 2, 3, 9]),
        (2, [1, 9, 2, 3]),
    ],
)
def test_be18_a_new_card_goes_to_the_top_the_bottom_or_above_another(
    before: BeforeDeal, order: list[int]
) -> None:
    assert place([1, 2, 3], 9, before) == order


@pytest.mark.parametrize(
    ("before", "order"),
    [
        (TOP, [3, 1, 2]),
        (None, [1, 2, 3]),
        (1, [3, 1, 2]),
        (3, [1, 2, 3]),
    ],
)
def test_be18_a_card_already_in_the_column_moves_within_it(
    before: BeforeDeal, order: list[int]
) -> None:
    assert place([1, 2, 3], 3, before) == order


def test_be18_an_empty_column_takes_the_card() -> None:
    assert place([], 9) == [9]


def test_be18_a_card_that_is_not_in_the_column_is_refused() -> None:
    with pytest.raises(InvalidError) as error:
        place([1, 2], 9, 7)

    assert set(error.value.fields) == {"before_deal_id"}
