"""``/api/contacts``."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.common import RecordId
from accountable.api.schemas.contacts import (
    ContactCreate,
    ContactDetailResponse,
    ContactResponse,
    ContactUpdate,
)
from accountable.application.use_cases import contacts
from accountable.domain.contact import ContactStatus

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


@router.get("")
def list_contacts(
    services: ServicesDep,
    search: str = "",
    status: ContactStatus | None = None,
    include_retired: bool = False,
) -> list[ContactResponse]:
    """Contacts, optionally searched and filtered by status."""
    found = contacts.list_contacts(services.unit_of_work, search, status, include_retired)
    return [ContactResponse.of(item) for item in found]


@router.post("", status_code=201)
def create_contact(services: ServicesDep, body: ContactCreate) -> ContactResponse:
    """Add a contact."""
    return ContactResponse.of(
        contacts.create_contact(services.unit_of_work, services.clock, body.model_dump())
    )


@router.get("/{contact_id}")
def get_contact(
    services: ServicesDep, contact_id: RecordId, include_cancelled: bool = False
) -> ContactDetailResponse:
    """A contact with their deals."""
    detail = contacts.get_contact(services.unit_of_work, contact_id, include_cancelled)
    return ContactDetailResponse.of_detail(detail)


@router.patch("/{contact_id}")
def update_contact(
    services: ServicesDep, contact_id: RecordId, body: ContactUpdate
) -> ContactResponse:
    """Change a contact."""
    changes = body.model_dump(exclude_unset=True)
    return ContactResponse.of(
        contacts.update_contact(services.unit_of_work, services.clock, contact_id, changes)
    )


@router.post("/{contact_id}/retire")
def retire_contact(services: ServicesDep, contact_id: RecordId) -> ContactResponse:
    """Retire a contact."""
    return ContactResponse.of(
        contacts.retire_contact(services.unit_of_work, services.clock, contact_id)
    )


@router.post("/{contact_id}/restore")
def restore_contact(services: ServicesDep, contact_id: RecordId) -> ContactResponse:
    """Restore a retired contact."""
    return ContactResponse.of(
        contacts.restore_contact(services.unit_of_work, services.clock, contact_id)
    )
