"""List, read, create, change, cancel, and restore deals."""

from collections.abc import Mapping
from dataclasses import replace
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork, UnitOfWorkFactory
from accountable.application.read_models import DealDetail, DealView
from accountable.application.use_cases.common import matches, require
from accountable.application.use_cases.deal_common import (
    KIND,
    load_editable,
    place_card,
    record_stage,
    view,
    views,
)
from accountable.domain.contact import Contact
from accountable.domain.deal import Deal
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.organization import Organization
from accountable.domain.retirement import is_out_of_use
from accountable.domain.stage import DEFAULT_PROBABILITIES, Stage


def _active_organization(work: UnitOfWork, organization_id: int) -> Organization:
    organization = work.organizations.get(organization_id)
    if organization is None or is_out_of_use(organization):
        raise InvalidError({"organization_id": "Choose an active organization."})
    return organization


def _active_contact(work: UnitOfWork, contact_id: int) -> Contact:
    contact = work.contacts.get(contact_id)
    if contact is None or is_out_of_use(contact):
        raise InvalidError({"main_contact_id": "Choose an active contact."})
    return contact


def list_deals(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    search: str = "",
    stage: Stage | None = None,
    include_cancelled: bool = False,
) -> list[DealView]:
    """Deals whose name, organization, or main contact contains the search."""
    with unit_of_work() as work:
        deals = [
            deal
            for deal in work.deals.list_all()
            if (include_cancelled or deal.cancelled_at is None)
            and (stage is None or deal.stage is stage)
        ]
        return [
            item
            for item in views(work, clock, deals)
            if matches(search, item.deal.sale_name, item.organization_name, item.main_contact_name)
        ]


def get_deal(unit_of_work: UnitOfWorkFactory, clock: Clock, deal_id: int) -> DealDetail:
    """A deal with its stage history."""
    with unit_of_work() as work:
        deal = require(work.deals, deal_id, KIND)
        history = sorted(
            (entry for entry in work.stage_history.list_all() if entry.deal_id == deal_id),
            key=lambda entry: (entry.changed_at, entry.id),
        )
        return DealDetail(view(work, clock, deal), history)


def create_deal(
    unit_of_work: UnitOfWorkFactory, clock: Clock, values: Mapping[str, Any]
) -> DealView:
    """Add a deal at the top of its stage's column.

    A closed deal closes today unless a date is given. It gets a stage history entry
    and no timeline entry.

    Args:
        unit_of_work: Access to the data.
        clock: The source of dates.
        values: The deal's values. ``probability`` defaults to the stage's.

    Raises:
        InvalidError: When a value is missing or not allowed.
    """
    given = dict(values)
    stage: Stage = given["stage"]
    probability = given.pop("probability", None)
    if probability is None:
        probability = DEFAULT_PROBABILITIES[stage]
    elif not stage.is_open and probability != DEFAULT_PROBABILITIES[stage]:
        raise InvalidError({"probability": "A closed deal has a fixed probability."})
    if not stage.is_open and given.get("actual_close_date") is None:
        given["actual_close_date"] = clock.today()
    now = clock.now()
    deal = Deal(**given, probability=probability, created_at=now, updated_at=now)
    deal.check(clock.today())
    with unit_of_work() as work:
        _active_organization(work, deal.organization_id)
        deal.check_main_contact(_active_contact(work, deal.main_contact_id))
        stored = place_card(work, work.deals.add(deal))
        record_stage(work, clock, stored)
        result = view(work, clock, stored)
        work.commit()
    return result


def update_deal(
    unit_of_work: UnitOfWorkFactory, clock: Clock, deal_id: int, changes: Mapping[str, Any]
) -> DealView:
    """Change the given values of a deal. The stage is changed by moving or reopening.

    Raises:
        NotFoundError: When there is no such deal.
        ConflictError: When it is cancelled, or a closed deal's probability would change.
        InvalidError: When a value is not allowed.
    """
    with unit_of_work() as work:
        deal = load_editable(work, deal_id)
        probability = changes.get("probability", deal.probability)
        if not deal.stage.is_open and probability != deal.probability:
            raise ConflictError("The probability of a closed deal cannot be changed.")
        changed = replace(deal, **changes, updated_at=clock.now())
        changed.check(clock.today())
        # An unchanged organization or contact may since have been retired.
        if changed.organization_id != deal.organization_id:
            _active_organization(work, changed.organization_id)
        if changed.main_contact_id != deal.main_contact_id:
            _active_contact(work, changed.main_contact_id)
        contact = require(work.contacts, changed.main_contact_id, "contact")
        changed.check_main_contact(contact)
        work.deals.update(changed)
        result = view(work, clock, changed)
        work.commit()
    return result


def cancel_deal(unit_of_work: UnitOfWorkFactory, clock: Clock, deal_id: int) -> DealView:
    """Cancel a deal. It keeps its stage and nothing linked to it changes.

    Raises:
        NotFoundError: When there is no such deal.
    """
    with unit_of_work() as work:
        deal = require(work.deals, deal_id, KIND)
        if deal.cancelled_at is None:
            now = clock.now()
            deal = replace(deal, cancelled_at=now, updated_at=now)
            work.deals.update(deal)
        result = view(work, clock, deal)
        work.commit()
    return result


def _contact_for_restore(work: UnitOfWork, deal: Deal, contact_id: int | None) -> int:
    """The main contact a restored deal will have."""
    current = require(work.contacts, deal.main_contact_id, "contact")
    if not (deal.stage.is_open and is_out_of_use(current)):
        if contact_id is not None:
            raise InvalidError({"main_contact_id": "This deal keeps its main contact."})
        return current.id
    if contact_id is None:
        raise ConflictError(
            f"{current.full_name} is retired. Choose a new main contact to restore this deal."
        )
    deal = replace(deal, main_contact_id=contact_id)
    deal.check_main_contact(_active_contact(work, contact_id))
    return contact_id


def restore_deal(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    deal_id: int,
    main_contact_id: int | None = None,
) -> DealView:
    """Bring a cancelled deal back, at the top of its stage's column.

    Args:
        unit_of_work: Access to the data.
        clock: The source of dates.
        deal_id: The deal.
        main_contact_id: A new main contact, only for an open deal whose own is retired.

    Raises:
        NotFoundError: When there is no such deal.
        ConflictError: When an open deal's organization is retired, or it needs a new
            main contact and none was given.
        InvalidError: When the contact cannot be chosen, or none was needed.
    """
    with unit_of_work() as work:
        deal = require(work.deals, deal_id, KIND)
        if deal.cancelled_at is None:
            if main_contact_id is not None:
                raise InvalidError({"main_contact_id": "This deal keeps its main contact."})
            return view(work, clock, deal)
        organization = require(work.organizations, deal.organization_id, "organization")
        if deal.stage.is_open and is_out_of_use(organization):
            raise ConflictError(f"{organization.name} is retired. Restore it first.")
        restored = replace(
            deal,
            main_contact_id=_contact_for_restore(work, deal, main_contact_id),
            cancelled_at=None,
            updated_at=clock.now(),
        )
        restored = place_card(work, restored)
        result = view(work, clock, restored)
        work.commit()
    return result
