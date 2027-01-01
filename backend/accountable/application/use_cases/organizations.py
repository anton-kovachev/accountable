"""List, read, change, retire, and restore organizations."""

from collections.abc import Mapping
from dataclasses import replace
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import ContactWithOrganization, OrganizationDetail
from accountable.application.use_cases.common import matches, require
from accountable.domain.organization import Organization
from accountable.domain.retirement import check_can_retire, check_editable

KIND = "organization"


def list_organizations(
    unit_of_work: UnitOfWorkFactory, search: str = "", include_retired: bool = False
) -> list[Organization]:
    """Organizations whose name, industry, or business type contains the search."""
    with unit_of_work() as work:
        return [
            organization
            for organization in work.organizations.list_all()
            if (include_retired or organization.retired_at is None)
            and matches(
                search,
                organization.name,
                organization.industry,
                organization.business_type,
            )
        ]


def get_organization(
    unit_of_work: UnitOfWorkFactory,
    organization_id: int,
    include_retired: bool = False,
    include_cancelled: bool = False,
) -> OrganizationDetail:
    """An organization with its contacts and deals."""
    with unit_of_work() as work:
        organization = require(work.organizations, organization_id, KIND)
        contacts = [
            ContactWithOrganization(contact, organization.name)
            for contact in work.contacts.list_all()
            if contact.organization_id == organization_id
            and (include_retired or contact.retired_at is None)
        ]
        deals = [
            deal
            for deal in work.deals.list_all()
            if deal.organization_id == organization_id
            and (include_cancelled or deal.cancelled_at is None)
        ]
        return OrganizationDetail(organization, contacts, deals)


def create_organization(
    unit_of_work: UnitOfWorkFactory, clock: Clock, values: Mapping[str, Any]
) -> Organization:
    """Add an organization.

    Raises:
        InvalidError: When a value is missing or not allowed.
    """
    now = clock.now()
    organization = Organization(**values, created_at=now, updated_at=now)
    organization.check()
    with unit_of_work() as work:
        stored = work.organizations.add(organization)
        work.commit()
    return stored


def update_organization(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    organization_id: int,
    changes: Mapping[str, Any],
) -> Organization:
    """Change the given values of an organization.

    Raises:
        NotFoundError: When there is no such organization.
        ConflictError: When it is retired.
        InvalidError: When a value is not allowed.
    """
    with unit_of_work() as work:
        organization = require(work.organizations, organization_id, KIND)
        check_editable(organization)
        changed = replace(organization, **changes, updated_at=clock.now())
        changed.check()
        work.organizations.update(changed)
        work.commit()
    return changed


def retire_organization(
    unit_of_work: UnitOfWorkFactory, clock: Clock, organization_id: int
) -> Organization:
    """Retire an organization. Nothing linked to it changes.

    Raises:
        NotFoundError: When there is no such organization.
        ConflictError: When it has open deals.
    """
    with unit_of_work() as work:
        organization = require(work.organizations, organization_id, KIND)
        if organization.retired_at is not None:
            return organization
        deals = (d for d in work.deals.list_all() if d.organization_id == organization_id)
        check_can_retire(organization.name, deals)
        now = clock.now()
        retired = replace(organization, retired_at=now, updated_at=now)
        work.organizations.update(retired)
        work.commit()
    return retired


def restore_organization(
    unit_of_work: UnitOfWorkFactory, clock: Clock, organization_id: int
) -> Organization:
    """Bring a retired organization back.

    Raises:
        NotFoundError: When there is no such organization.
    """
    with unit_of_work() as work:
        organization = require(work.organizations, organization_id, KIND)
        if organization.retired_at is None:
            return organization
        restored = replace(organization, retired_at=None, updated_at=clock.now())
        work.organizations.update(restored)
        work.commit()
    return restored
