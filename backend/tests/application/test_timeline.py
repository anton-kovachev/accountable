"""BE-21: what each record's timeline shows, and in what order."""

from datetime import UTC, datetime
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import RecordType
from accountable.application.use_cases.activities import add_activity
from accountable.application.use_cases.contacts import create_contact
from accountable.application.use_cases.move_deal import move_deal
from accountable.application.use_cases.timeline import get_timeline
from accountable.domain.activity import ActivityType
from accountable.domain.stage import Stage
from tests.helpers import new_deal


def described(
    unit_of_work: UnitOfWorkFactory, record_type: RecordType, record_id: int
) -> list[str]:
    return [
        item.activity.description for item in get_timeline(unit_of_work, record_type, record_id)
    ]


def log(
    unit_of_work: UnitOfWorkFactory, clock: Clock, description: str, day: int, **link: Any
) -> None:
    add_activity(
        unit_of_work,
        clock,
        {
            "type": ActivityType.NOTE,
            "description": description,
            "occurred_at": datetime(2026, 6, day, 9, tzinfo=UTC),
            **link,
        },
    )


def test_be21_timelines_roll_up_show_each_entry_once_and_put_the_newest_first(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    colleague = create_contact(
        unit_of_work,
        clock,
        {
            "first_name": "Ivo",
            "last_name": "Lund",
            "email": "ivo@northwind.example",
            "status": "lead",
            "organization_id": deal.organization_id,
        },
    ).contact
    other = new_deal(unit_of_work, clock, sale_name="Somewhere else").deal
    log(unit_of_work, clock, "On the deal", 12, deal_id=deal.id)
    log(unit_of_work, clock, "On the main contact", 14, contact_id=deal.main_contact_id)
    log(unit_of_work, clock, "On a colleague", 11, contact_id=colleague.id)
    log(unit_of_work, clock, "On the organization", 13, organization_id=deal.organization_id)
    log(unit_of_work, clock, "On another deal", 15, deal_id=other.id)
    move_deal(unit_of_work, clock, deal.id, Stage.NEGOTIATION)

    moved = "Moved from Proposal to Negotiation"
    own = described(unit_of_work, RecordType.DEAL, deal.id)
    of_contact = described(unit_of_work, RecordType.CONTACT, deal.main_contact_id)
    of_organization = described(unit_of_work, RecordType.ORGANIZATION, deal.organization_id)

    # The stage entry was written at noon on 17 June, the latest of all.
    assert len(own) == 2
    assert own[0].startswith(moved)
    assert own[1] == "On the deal"
    assert of_contact == [own[0], "On the main contact", "On the deal"]
    assert of_organization == [
        own[0],
        "On the main contact",
        "On the organization",
        "On the deal",
        "On a colleague",
    ]
    assert described(unit_of_work, RecordType.CONTACT, colleague.id) == ["On a colleague"]


def test_be21_each_entry_names_the_record_it_is_linked_to(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    log(unit_of_work, clock, "On the deal", 15, deal_id=deal.id)
    log(unit_of_work, clock, "On the main contact", 14, contact_id=deal.main_contact_id)
    log(unit_of_work, clock, "On the organization", 13, organization_id=deal.organization_id)

    items = get_timeline(unit_of_work, RecordType.ORGANIZATION, deal.organization_id)

    assert [(item.record_type, item.record_name) for item in items] == [
        (RecordType.DEAL, "Cold store"),
        (RecordType.CONTACT, "Zelda Quorn"),
        (RecordType.ORGANIZATION, "Northwind"),
    ]
