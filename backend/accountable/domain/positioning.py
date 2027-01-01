"""The order of cards within a stage."""

from collections.abc import Sequence
from enum import Enum

from accountable.domain.errors import InvalidError


class Top(Enum):
    """No card was named: put the deal at the top of the column."""

    TOP = "top"


TOP = Top.TOP

# A card id means above that card, and ``None`` means the bottom of the column.
BeforeDeal = int | None | Top


def place(column: Sequence[int], deal_id: int, before: BeforeDeal = TOP) -> list[int]:
    """The column's deal ids, in order, with one deal put in its place.

    Args:
        column: The ids now in the column, top first, with or without the deal.
        deal_id: The deal to place.
        before: Where it goes.

    Raises:
        InvalidError: When the named card is not in the column.
    """
    if before == deal_id and deal_id in column:
        return list(column)
    order = [other for other in column if other != deal_id]
    if isinstance(before, Top):
        index = 0
    elif before is None:
        index = len(order)
    elif before in order:
        index = order.index(before)
    else:
        raise InvalidError({"before_deal_id": "That card is not in this column."})
    order.insert(index, deal_id)
    return order
