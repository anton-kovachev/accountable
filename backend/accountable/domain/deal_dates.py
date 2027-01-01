"""Rules that depend on today's date: late, overdue, retention, and reopening."""

from datetime import date

from accountable.domain.activity import Activity
from accountable.domain.deal import Deal


def is_late(deal: Deal, today: date) -> bool:
    """An open deal is late when its expected close date is before today."""
    return deal.cancelled_at is None and deal.stage.is_open and deal.expected_close_date < today


def is_overdue(activity: Activity, today: date) -> bool:
    """A follow-up is overdue when its date is before today and it is not done."""
    due = activity.follow_up_date
    return due is not None and due < today and not activity.follow_up_done


def _within(closed_on: date | None, days: int, today: date) -> bool:
    return closed_on is not None and (today - closed_on).days <= days


def is_on_board(deal: Deal, today: date, retention_days: int) -> bool:
    """Open deals are on the board; closed ones until the retention period has passed."""
    if deal.cancelled_at is not None:
        return False
    return deal.stage.is_open or _within(deal.actual_close_date, retention_days, today)


def can_reopen(deal: Deal, today: date, reopening_days: int) -> bool:
    """A closed deal can be reopened while the reopening period lasts."""
    if deal.cancelled_at is not None or deal.stage.is_open:
        return False
    return _within(deal.actual_close_date, reopening_days, today)
