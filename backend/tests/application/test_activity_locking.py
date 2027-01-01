"""BE-22: activities lock and unlock as their record closes, retires, or comes back."""

from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import ActivityView, RecordType
from accountable.application.use_cases import contacts, deals, organizations
from accountable.application.use_cases.activities import (
    add_activity,
    complete_follow_up,
    update_activity,
)
from accountable.application.use_cases.move_deal import move_deal
from accountable.application.use_cases.reopen_deal import reopen_deal
from accountable.application.use_cases.timeline import get_timeline
from accountable.domain.activity import ActivityType
from accountable.domain.errors import ConflictError
from accountable.domain.stage import Stage
from tests.helpers import TODAY, new_deal

TOMORROW = TODAY + timedelta(days=1)
Step = Callable[[], object]


def log(unit_of_work: UnitOfWorkFactory, clock: Clock, **values: Any) -> ActivityView:
    given = {"type": ActivityType.NOTE, "description": "Call back", **values}
    return add_activity(unit_of_work, clock, given)


def editable(unit_of_work: UnitOfWorkFactory, entry: ActivityView) -> bool:
    [found] = [
        item
        for item in get_timeline(unit_of_work, entry.record_type, entry.record_id)
        if item.activity.id == entry.activity.id
    ]
    return found.editable


def assert_locks_and_unlocks(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    link: dict[str, int],
    lock: Step,
    unlock: Step,
) -> None:
    entry = log(unit_of_work, clock, follow_up_date=TOMORROW, **link)
    changes = {"description": "Call back on Friday"}
    assert editable(unit_of_work, entry)

    lock()

    assert not editable(unit_of_work, entry)
    with pytest.raises(ConflictError):
        update_activity(unit_of_work, clock, entry.activity.id, changes)
    with pytest.raises(ConflictError):
        log(unit_of_work, clock, **link)
    done = complete_follow_up(unit_of_work, clock, entry.activity.id)
    assert done.activity.follow_up_done
    assert not done.editable

    unlock()

    assert editable(unit_of_work, entry)
    update_activity(unit_of_work, clock, entry.activity.id, changes)
    log(unit_of_work, clock, **link)


@pytest.mark.parametrize("closed_as", [Stage.WON, Stage.LOST])
def test_be22_closing_a_deal_locks_it_and_reopening_unlocks_it(
    unit_of_work: UnitOfWorkFactory, clock: Clock, closed_as: Stage
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    value = 100_000 if closed_as is Stage.WON else None

    assert_locks_and_unlocks(
        unit_of_work,
        clock,
        {"deal_id": deal.id},
        lambda: move_deal(unit_of_work, clock, deal.id, closed_as, actual_value_cents=value),
        lambda: reopen_deal(
            unit_of_work, clock, deal.id, Stage.PROPOSAL, TODAY + timedelta(days=30)
        ),
    )


def test_be22_cancelling_a_deal_locks_it_and_restoring_unlocks_it(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal

    assert_locks_and_unlocks(
        unit_of_work,
        clock,
        {"deal_id": deal.id},
        lambda: deals.cancel_deal(unit_of_work, clock, deal.id),
        lambda: deals.restore_deal(unit_of_work, clock, deal.id),
    )


@pytest.mark.parametrize("record_type", [RecordType.ORGANIZATION, RecordType.CONTACT])
def test_be22_retiring_locks_a_record_and_restoring_unlocks_it(
    unit_of_work: UnitOfWorkFactory, clock: Clock, record_type: RecordType
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    deals.cancel_deal(unit_of_work, clock, deal.id)
    if record_type is RecordType.ORGANIZATION:
        record_id = deal.organization_id
        retire: Callable[..., object] = organizations.retire_organization
        restore: Callable[..., object] = organizations.restore_organization
    else:
        record_id = deal.main_contact_id
        retire, restore = contacts.retire_contact, contacts.restore_contact

    assert_locks_and_unlocks(
        unit_of_work,
        clock,
        {f"{record_type}_id": record_id},
        lambda: retire(unit_of_work, clock, record_id),
        lambda: restore(unit_of_work, clock, record_id),
    )


def test_be22_a_deal_stays_editable_when_its_main_contact_is_still_working_on_it(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    entry = log(unit_of_work, clock, deal_id=deal.id)

    move_deal(unit_of_work, clock, deal.id, Stage.NEGOTIATION)

    assert editable(unit_of_work, entry)
