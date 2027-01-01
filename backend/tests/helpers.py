"""Helpers shared by the tests."""

from collections.abc import Sequence
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import DealView
from accountable.application.use_cases import contacts, deals, organizations
from accountable.domain.activity import Activity
from accountable.domain.record import Record
from accountable.domain.stage import Stage, StageChange
from accountable.infrastructure.clock import SystemClock

TODAY = date(2026, 6, 17)


def clock_on(day: date, at: time = time(12)) -> SystemClock:
    """A clock that stands still, in a place whose local time is UTC."""
    return SystemClock(utc_now=lambda: datetime.combine(day, at, tzinfo=UTC), zone=UTC)


def new_deal(unit_of_work: UnitOfWorkFactory, clock: Clock, **values: Any) -> DealView:
    """A deal for a new organization and contact, so that sample data plays no part."""
    with unit_of_work() as work:
        number = len(work.contacts.list_all())
    organization = organizations.create_organization(unit_of_work, clock, {"name": "Northwind"})
    contact = contacts.create_contact(
        unit_of_work,
        clock,
        {
            "first_name": "Zelda",
            "last_name": "Quorn",
            "email": f"zelda{number}@northwind.example",
            "status": "qualified",
            "organization_id": organization.id,
        },
    ).contact
    return deals.create_deal(
        unit_of_work,
        clock,
        {
            "sale_name": "Cold store",
            "organization_id": organization.id,
            "main_contact_id": contact.id,
            "stage": Stage.PROPOSAL,
            "forecast_value_cents": 100_000,
            "expected_close_date": clock.today() + timedelta(days=30),
            **values,
        },
    )


def history_of(unit_of_work: UnitOfWorkFactory, deal_id: int) -> list[StageChange]:
    with unit_of_work() as work:
        return [entry for entry in work.stage_history.list_all() if entry.deal_id == deal_id]


def timeline_of(unit_of_work: UnitOfWorkFactory, deal_id: int) -> list[Activity]:
    with unit_of_work() as work:
        return [entry for entry in work.activities.list_all() if entry.deal_id == deal_id]


def stored_data(unit_of_work: UnitOfWorkFactory) -> dict[str, Sequence[Record] | object]:
    """Everything in the database, for comparing before and after."""
    with unit_of_work() as work:
        return {
            "organizations": work.organizations.list_all(),
            "contacts": work.contacts.list_all(),
            "deals": work.deals.list_all(),
            "stage_history": work.stage_history.list_all(),
            "activities": work.activities.list_all(),
            "settings": work.settings.get(),
        }
