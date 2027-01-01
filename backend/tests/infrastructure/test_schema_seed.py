"""BE-01 and BE-02: a new database gets the schema and the sample data."""

from collections.abc import Iterable
from dataclasses import replace
from datetime import date, timedelta
from pathlib import Path

import pytest
from sqlalchemy.exc import IntegrityError

from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.use_cases.seed_data import seed_if_empty
from accountable.domain.activity import Activity, ActivityKind
from accountable.domain.contact import ContactStatus, email_key
from accountable.domain.deal_dates import is_late, is_overdue
from accountable.domain.stage import Stage
from accountable.infrastructure.database import create_schema, open_database
from accountable.infrastructure.unit_of_work import unit_of_work_factory
from tests.helpers import TODAY, clock_on, stored_data

# Ordinary day, first of a month, last day of a year, the days around a leap day.
SEED_DAYS = [
    TODAY,
    date(2026, 7, 1),
    date(2026, 12, 31),
    date(2027, 1, 1),
    date(2028, 2, 29),
    date(2028, 3, 1),
]


def seeded(path: Path, day: date) -> UnitOfWorkFactory:
    engine = open_database(path)
    create_schema(engine)
    unit_of_work = unit_of_work_factory(engine)
    assert seed_if_empty(unit_of_work, clock_on(day))
    return unit_of_work


def test_the_same_date_gives_the_same_data(tmp_path: Path) -> None:
    first = seeded(tmp_path / "new" / "first.db", TODAY)
    second = seeded(tmp_path / "second.db", TODAY)

    data = stored_data(first)

    assert data == stored_data(second)
    assert all(data.values())


def test_links_to_missing_records_are_refused(unit_of_work: UnitOfWorkFactory) -> None:
    with unit_of_work() as work:
        contact = work.contacts.list_all()[0]
        orphan = replace(contact, email="ada@nowhere.example", organization_id=9999)
        with pytest.raises(IntegrityError, match="FOREIGN KEY"):
            work.contacts.add(orphan)


@pytest.mark.parametrize("day", SEED_DAYS)
def test_seed_covers_what_the_screens_show(tmp_path: Path, day: date) -> None:
    unit_of_work = seeded(tmp_path / "seed.db", day)
    with unit_of_work() as work:
        organizations = work.organizations.list_all()
        contacts = work.contacts.list_all()
        deals = work.deals.list_all()
        history = work.stage_history.list_all()
        activities = work.activities.list_all()
        settings = work.settings.get()

    assert settings is not None and settings.salesperson_name
    assert len({organization.industry for organization in organizations}) > 3
    assert {deal.stage for deal in deals} == set(Stage)
    assert {contact.status for contact in contacts} == set(ContactStatus)
    assert len({email_key(contact.email) for contact in contacts}) == len(contacts)

    assert any(is_late(deal, day) for deal in deals)
    assert any(deal.stage.is_open and deal.expected_close_date > day for deal in deals)
    this_month = day.replace(day=1)
    for outcome in (Stage.WON, Stage.LOST):
        closed = [deal.actual_close_date for deal in deals if deal.stage is outcome]
        assert any(closed_on and closed_on < this_month for closed_on in closed)
    assert any(deal.stage is Stage.WON and deal.actual_close_date == day for deal in deals)

    follow_ups = [activity for activity in activities if activity.follow_up_date]
    assert any(is_overdue(activity, day) for activity in follow_ups)
    assert any(a.follow_up_date and a.follow_up_date > day for a in follow_ups)

    for deal in deals:
        changes = [change for change in history if change.deal_id == deal.id]
        assert changes[0].from_stage is None
        assert changes[-1].to_stage is deal.stage
        assert [c.to_stage for c in changes[:-1]] == [c.from_stage for c in changes[1:]]
        assert [c.changed_at for c in changes] == sorted(c.changed_at for c in changes)


@pytest.mark.parametrize("day", SEED_DAYS)
def test_seed_records_are_valid(tmp_path: Path, day: date) -> None:
    clock = clock_on(day)
    unit_of_work = seeded(tmp_path / "seed.db", day)
    with unit_of_work() as work:
        organizations = work.organizations.list_all()
        contacts = {contact.id: contact for contact in work.contacts.list_all()}
        deals = work.deals.list_all()
        history = work.stage_history.list_all()
        activities = work.activities.list_all()

    for organization in organizations:
        organization.check()
        assert any(c.organization_id == organization.id for c in contacts.values())
    for contact in contacts.values():
        contact.check()
    for deal in deals:
        deal.check(day)
        deal.check_main_contact(contacts[deal.main_contact_id])
        assert clock.local_date(deal.created_at) <= (deal.actual_close_date or day)
    for activity in activities:
        activity.check(clock.local_date(activity.occurred_at))

    moments = [activity.occurred_at for activity in activities]
    moments += [change.changed_at for change in history]
    assert max(moments) <= clock.now()
    assert timelines_complete(contacts, activities)
    assert {deal.id for deal in deals} <= {activity.deal_id for activity in activities}
    for stage in Stage:
        positions = sorted(deal.pipeline_position for deal in deals if deal.stage is stage)
        assert positions == list(range(len(positions)))


def timelines_complete(contacts: Iterable[int], activities: list[Activity]) -> bool:
    logged = [activity for activity in activities if activity.kind is ActivityKind.USER]
    return set(contacts) <= {activity.contact_id for activity in logged}


def test_seed_is_relative_to_the_day(tmp_path: Path) -> None:
    later = TODAY + timedelta(days=100)

    with seeded(tmp_path / "a.db", TODAY)() as work:
        first = [deal.expected_close_date for deal in work.deals.list_all()][:5]
    with seeded(tmp_path / "b.db", later)() as work:
        second = [deal.expected_close_date for deal in work.deals.list_all()][:5]

    assert second == [day + timedelta(days=100) for day in first]
