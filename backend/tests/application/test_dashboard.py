"""BE-25: the follow-ups and recent activity shown on the dashboard."""

from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from sqlalchemy import Engine

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import ActivityView, Dashboard
from accountable.application.use_cases.activities import add_activity, complete_follow_up
from accountable.application.use_cases.contacts import (
    create_contact,
    restore_contact,
    retire_contact,
)
from accountable.application.use_cases.dashboard import get_dashboard
from accountable.application.use_cases.deals import cancel_deal, restore_deal
from accountable.application.use_cases.organizations import (
    create_organization,
    restore_organization,
    retire_organization,
)
from accountable.domain.activity import ActivityType
from accountable.domain.settings import Settings
from accountable.infrastructure.unit_of_work import unit_of_work_factory
from tests.helpers import TODAY, new_deal


@pytest.fixture
def empty(engine: Engine) -> UnitOfWorkFactory:
    """A database with settings and no records."""
    factory = unit_of_work_factory(engine)
    with factory() as work:
        work.settings.save(Settings(salesperson_name="Sam Carter"))
        work.commit()
    return factory


def log(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    description: str,
    days_ago: int = 0,
    due_in: int | None = None,
    **link: Any,
) -> int:
    values: dict[str, Any] = {
        "type": ActivityType.NOTE,
        "description": description,
        "occurred_at": datetime(2026, 6, 17, 9, tzinfo=UTC) - timedelta(days=days_ago),
        **link,
    }
    if due_in is not None:
        values["follow_up_date"] = TODAY + timedelta(days=due_in)
    return add_activity(unit_of_work, clock, values).activity.id


def texts(items: list[ActivityView]) -> list[str]:
    return [item.activity.description for item in items]


def waiting(board: Dashboard) -> list[str]:
    follow_ups = board.follow_ups
    return texts(follow_ups.overdue + follow_ups.today + follow_ups.upcoming)


def test_be25_follow_ups_are_grouped_and_the_soonest_come_first(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    deal_id = new_deal(empty, clock).deal.id
    for name, due_in in (
        ("Next week", 7),
        ("Yesterday", -1),
        ("Today", 0),
        ("Last week", -7),
        ("Tomorrow", 1),
    ):
        log(empty, clock, name, days_ago=10, due_in=due_in, deal_id=deal_id)
    log(empty, clock, "No follow-up", deal_id=deal_id)
    done = log(empty, clock, "Done", days_ago=10, due_in=-2, deal_id=deal_id)
    complete_follow_up(empty, clock, done)

    follow_ups = get_dashboard(empty, clock).follow_ups

    assert texts(follow_ups.overdue) == ["Last week", "Yesterday"]
    assert texts(follow_ups.today) == ["Today"]
    assert texts(follow_ups.upcoming) == ["Tomorrow", "Next week"]


def test_be25_recent_activity_is_the_latest_ten_newest_first(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    deal_id = new_deal(empty, clock).deal.id
    for days_ago in (5, 11, 0, 8, 3, 1, 9, 2, 10, 7, 4, 6):
        log(empty, clock, f"{days_ago} days ago", days_ago=days_ago, deal_id=deal_id)

    recent = get_dashboard(empty, clock).recent_activity

    assert texts(recent) == [f"{days_ago} days ago" for days_ago in range(10)]


def test_be25_entries_of_retired_and_cancelled_records_are_hidden_until_restored(
    empty: UnitOfWorkFactory, clock: Clock
) -> None:
    organization = create_organization(empty, clock, {"name": "Harbour"})
    contact = create_contact(
        empty,
        clock,
        {
            "first_name": "Ivo",
            "last_name": "Lund",
            "email": "ivo@harbour.example",
            "status": "lead",
            "organization_id": organization.id,
        },
    ).contact
    deal = new_deal(empty, clock).deal
    log(empty, clock, "On the organization", 1, due_in=1, organization_id=organization.id)
    log(empty, clock, "On the contact", 2, due_in=2, contact_id=contact.id)
    log(empty, clock, "On the deal", 3, due_in=3, deal_id=deal.id)

    retire_organization(empty, clock, organization.id)
    retire_contact(empty, clock, contact.id)
    cancel_deal(empty, clock, deal.id)
    hidden = get_dashboard(empty, clock)

    assert waiting(hidden) == []
    assert hidden.recent_activity == []

    restore_organization(empty, clock, organization.id)
    restore_contact(empty, clock, contact.id)
    restore_deal(empty, clock, deal.id)
    shown = get_dashboard(empty, clock)

    everything = ["On the organization", "On the contact", "On the deal"]
    assert waiting(shown) == everything
    assert texts(shown.recent_activity) == everything
