"""Contact requests and responses."""

from dataclasses import asdict
from datetime import datetime

from pydantic import BaseModel

from accountable.api.schemas.common import (
    DealSummaryResponse,
    OptionalText,
    RequestModel,
    WholeNumber,
)
from accountable.application.read_models import ContactDetail, ContactWithOrganization
from accountable.domain.contact import ContactStatus


class ContactCreate(RequestModel):
    """A new contact."""

    first_name: str
    last_name: str
    email: str
    phone: OptionalText = None
    occupation: OptionalText = None
    organization_id: WholeNumber
    status: ContactStatus


class ContactUpdate(RequestModel):
    """Changes to a contact. Only the values sent are changed.

    The defaults of required values are never used; they allow leaving a value out,
    while an explicit ``null`` is still refused.
    """

    first_name: str = ""
    last_name: str = ""
    email: str = ""
    phone: OptionalText = None
    occupation: OptionalText = None
    organization_id: WholeNumber = 0
    status: ContactStatus = ContactStatus.LEAD


class ContactResponse(BaseModel):
    """A contact with the name of their organization."""

    id: int
    first_name: str
    last_name: str
    email: str
    phone: str | None
    occupation: str | None
    organization_id: int
    organization_name: str
    status: ContactStatus
    created_at: datetime
    updated_at: datetime
    retired_at: datetime | None

    @classmethod
    def of(cls, item: ContactWithOrganization) -> "ContactResponse":
        """Build the response."""
        return cls(**asdict(item.contact), organization_name=item.organization_name)


class ContactDetailResponse(ContactResponse):
    """A contact with the deals they are the main contact of."""

    deals: list[DealSummaryResponse]

    @classmethod
    def of_detail(cls, detail: ContactDetail) -> "ContactDetailResponse":
        """Build the response."""
        contact = ContactResponse.of(detail.contact)
        deals = [DealSummaryResponse.model_validate(deal) for deal in detail.deals]
        return cls(**contact.model_dump(), deals=deals)
