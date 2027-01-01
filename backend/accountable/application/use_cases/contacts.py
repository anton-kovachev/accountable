"""List, read, change, retire, and restore contacts."""

from collections.abc import Mapping
from dataclasses import replace
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork, UnitOfWorkFactory
from accountable.application.read_models import ContactDetail, ContactWithOrganization
from accountable.application.use_cases.common import matches, require
from accountable.domain.contact import Contact, ContactStatus, email_key
from accountable.domain.errors import InvalidError
from accountable.domain.retirement import check_can_retire, check_editable, is_out_of_use

KIND = "contact"


def _with_organization(work: UnitOfWork, contact: Contact) -> ContactWithOrganization:
    organization = require(work.organizations, contact.organization_id, "organization")
    return ContactWithOrganization(contact, organization.name)


def _check_email_is_free(work: UnitOfWork, contact: Contact) -> None:
    """No two contacts share an address, whether or not one of them is retired."""
    key = email_key(contact.email)
    for other in work.contacts.list_all():
        if other.id != contact.id and email_key(other.email) == key:
            message = (
                "Another contact already uses this email address."
                if other.retired_at is None
                else "A retired contact uses this email address. Restore that contact instead."
            )
            raise InvalidError({"email": message})


def list_contacts(
    unit_of_work: UnitOfWorkFactory,
    search: str = "",
    status: ContactStatus | None = None,
    include_retired: bool = False,
) -> list[ContactWithOrganization]:
    """Contacts whose name, email, or organization contains the search."""
    with unit_of_work() as work:
        names = {o.id: o.name for o in work.organizations.list_all()}
        found = []
        for contact in work.contacts.list_all():
            if contact.retired_at is not None and not include_retired:
                continue
            if status is not None and contact.status is not status:
                continue
            organization_name = names[contact.organization_id]
            if matches(search, contact.full_name, contact.email, organization_name):
                found.append(ContactWithOrganization(contact, organization_name))
        return found


def get_contact(
    unit_of_work: UnitOfWorkFactory, contact_id: int, include_cancelled: bool = False
) -> ContactDetail:
    """A contact with the deals they are the main contact of."""
    with unit_of_work() as work:
        contact = require(work.contacts, contact_id, KIND)
        deals = [
            deal
            for deal in work.deals.list_all()
            if deal.main_contact_id == contact_id
            and (include_cancelled or deal.cancelled_at is None)
        ]
        return ContactDetail(_with_organization(work, contact), deals)


def create_contact(
    unit_of_work: UnitOfWorkFactory, clock: Clock, values: Mapping[str, Any]
) -> ContactWithOrganization:
    """Add a contact to an active organization.

    Raises:
        InvalidError: When a value is missing or not allowed, the email is taken,
            or the organization cannot be chosen.
    """
    now = clock.now()
    contact = Contact(**values, created_at=now, updated_at=now)
    contact.check()
    with unit_of_work() as work:
        organization = work.organizations.get(contact.organization_id)
        if organization is None or is_out_of_use(organization):
            raise InvalidError({"organization_id": "Choose an active organization."})
        _check_email_is_free(work, contact)
        stored = work.contacts.add(contact)
        work.commit()
    return ContactWithOrganization(stored, organization.name)


def update_contact(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    contact_id: int,
    changes: Mapping[str, Any],
) -> ContactWithOrganization:
    """Change the given values of a contact.

    Raises:
        NotFoundError: When there is no such contact.
        ConflictError: When it is retired, or the organization would change.
        InvalidError: When a value is not allowed or the email is taken.
    """
    with unit_of_work() as work:
        contact = require(work.contacts, contact_id, KIND)
        check_editable(contact)
        contact.check_same_organization(changes.get("organization_id", contact.organization_id))
        changed = replace(contact, **changes, updated_at=clock.now())
        changed.check()
        _check_email_is_free(work, changed)
        work.contacts.update(changed)
        result = _with_organization(work, changed)
        work.commit()
    return result


def retire_contact(
    unit_of_work: UnitOfWorkFactory, clock: Clock, contact_id: int
) -> ContactWithOrganization:
    """Retire a contact. Nothing linked to them changes.

    Raises:
        NotFoundError: When there is no such contact.
        ConflictError: When they are the main contact of an open deal.
    """
    with unit_of_work() as work:
        contact = require(work.contacts, contact_id, KIND)
        if contact.retired_at is None:
            deals = (d for d in work.deals.list_all() if d.main_contact_id == contact_id)
            check_can_retire(contact.full_name, deals)
            now = clock.now()
            contact = replace(contact, retired_at=now, updated_at=now)
            work.contacts.update(contact)
        result = _with_organization(work, contact)
        work.commit()
    return result


def restore_contact(
    unit_of_work: UnitOfWorkFactory, clock: Clock, contact_id: int
) -> ContactWithOrganization:
    """Bring a retired contact back.

    Raises:
        NotFoundError: When there is no such contact.
    """
    with unit_of_work() as work:
        contact = require(work.contacts, contact_id, KIND)
        if contact.retired_at is not None:
            contact = replace(contact, retired_at=None, updated_at=clock.now())
            work.contacts.update(contact)
        result = _with_organization(work, contact)
        work.commit()
    return result
