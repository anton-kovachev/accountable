"""BE-10 and BE-11: retiring and restoring organizations and contacts."""

from dataclasses import replace

import pytest

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.use_cases import contacts, organizations
from accountable.domain.contact import Contact
from accountable.domain.deal import Deal
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.organization import Organization
from accountable.domain.retirement import check_editable, is_out_of_use
from accountable.domain.stage import Stage
from tests.helpers import TODAY, stored_data

NEW_CONTACT = {
    "first_name": "Priya",
    "last_name": "Raman",
    "email": "priya@northwind.example",
    "status": "lead",
}


def deal_values(deal: Deal, *, open_deal: bool, cancelled: bool, clock: Clock) -> Deal:
    return replace(
        deal,
        stage=Stage.PROPOSAL if open_deal else Stage.LOST,
        actual_close_date=None if open_deal else TODAY,
        actual_value_cents=None,
        cancelled_at=clock.now() if cancelled else None,
    )


@pytest.fixture
def linked(unit_of_work: UnitOfWorkFactory, clock: Clock) -> tuple[Organization, Contact, Deal]:
    """A new organization with one contact and one open deal."""
    organization = organizations.create_organization(
        unit_of_work, clock, {"name": "Northwind Traders"}
    )
    contact = contacts.create_contact(
        unit_of_work, clock, {**NEW_CONTACT, "organization_id": organization.id}
    ).contact
    now = clock.now()
    with unit_of_work() as work:
        deal = work.deals.add(
            Deal(
                sale_name="Cold store",
                organization_id=organization.id,
                main_contact_id=contact.id,
                stage=Stage.PROPOSAL,
                forecast_value_cents=100_000,
                probability=50,
                expected_close_date=TODAY,
                created_at=now,
                updated_at=now,
            )
        )
        work.commit()
    return organization, contact, deal


def set_deal(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    deal: Deal,
    *,
    open_deal: bool,
    cancelled: bool = False,
) -> None:
    with unit_of_work() as work:
        work.deals.update(deal_values(deal, open_deal=open_deal, cancelled=cancelled, clock=clock))
        work.commit()


def test_be10_open_deals_block_retirement_and_are_listed(
    unit_of_work: UnitOfWorkFactory, clock: Clock, linked: tuple[Organization, Contact, Deal]
) -> None:
    organization, contact, deal = linked
    before = stored_data(unit_of_work)

    for retire, record_id in (
        (organizations.retire_organization, organization.id),
        (contacts.retire_contact, contact.id),
    ):
        with pytest.raises(ConflictError) as refused:
            retire(unit_of_work, clock, record_id)

        assert [(b.id, b.name) for b in refused.value.blockers] == [(deal.id, "Cold store")]

    assert stored_data(unit_of_work) == before


@pytest.mark.parametrize(
    ("open_deal", "cancelled"), [(True, True), (False, False)], ids=["cancelled", "closed"]
)
def test_be10_retiring_changes_no_linked_record_and_restore_works(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    linked: tuple[Organization, Contact, Deal],
    open_deal: bool,
    cancelled: bool,
) -> None:
    organization, contact, deal = linked
    set_deal(unit_of_work, clock, deal, open_deal=open_deal, cancelled=cancelled)
    before = stored_data(unit_of_work)

    organizations.retire_organization(unit_of_work, clock, organization.id)
    contacts.retire_contact(unit_of_work, clock, contact.id)

    after = stored_data(unit_of_work)
    for unchanged in ("deals", "stage_history", "activities", "settings"):
        assert after[unchanged] == before[unchanged]
    with unit_of_work() as work:
        retired_organization = work.organizations.get(organization.id)
        retired_contact = work.contacts.get(contact.id)
    assert retired_organization == replace(organization, retired_at=clock.now())
    assert retired_contact == replace(contact, retired_at=clock.now())

    organizations.restore_organization(unit_of_work, clock, organization.id)
    contacts.restore_contact(unit_of_work, clock, contact.id)

    assert stored_data(unit_of_work) == before


def test_be11_retired_records_are_read_only(
    unit_of_work: UnitOfWorkFactory, clock: Clock, linked: tuple[Organization, Contact, Deal]
) -> None:
    organization, contact, deal = linked
    set_deal(unit_of_work, clock, deal, open_deal=False)
    organizations.retire_organization(unit_of_work, clock, organization.id)
    contacts.retire_contact(unit_of_work, clock, contact.id)
    before = stored_data(unit_of_work)

    with pytest.raises(ConflictError, match="retired"):
        organizations.update_organization(unit_of_work, clock, organization.id, {"name": "New"})
    with pytest.raises(ConflictError, match="retired"):
        contacts.update_contact(unit_of_work, clock, contact.id, {"first_name": "New"})

    assert stored_data(unit_of_work) == before


def test_be11_a_retired_organization_cannot_be_chosen(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    organization = organizations.create_organization(unit_of_work, clock, {"name": "Closed Ltd"})
    organizations.retire_organization(unit_of_work, clock, organization.id)

    with pytest.raises(InvalidError) as refused:
        contacts.create_contact(
            unit_of_work, clock, {**NEW_CONTACT, "organization_id": organization.id}
        )

    assert "organization_id" in refused.value.fields


def test_be11_retired_and_cancelled_records_are_out_of_use(
    clock: Clock, linked: tuple[Organization, Contact, Deal]
) -> None:
    organization, contact, deal = linked
    for record in (organization, contact, deal):
        assert not is_out_of_use(record)
        check_editable(record)

    for record in (
        replace(organization, retired_at=clock.now()),
        replace(contact, retired_at=clock.now()),
        replace(deal, cancelled_at=clock.now()),
    ):
        assert is_out_of_use(record)
        with pytest.raises(ConflictError):
            check_editable(record)


def test_be11_a_contacts_organization_cannot_change(
    unit_of_work: UnitOfWorkFactory, clock: Clock, linked: tuple[Organization, Contact, Deal]
) -> None:
    organization, contact, _ = linked
    other = organizations.create_organization(unit_of_work, clock, {"name": "Elsewhere"})

    with pytest.raises(ConflictError, match="organization cannot change"):
        contacts.update_contact(unit_of_work, clock, contact.id, {"organization_id": other.id})

    kept = contacts.update_contact(
        unit_of_work, clock, contact.id, {"organization_id": organization.id}
    )
    assert kept.contact.organization_id == organization.id
