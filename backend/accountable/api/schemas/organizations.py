"""Organization requests and responses."""

from datetime import datetime

from accountable.api.schemas.common import (
    DealSummaryResponse,
    OptionalText,
    RequestModel,
    ResponseModel,
    WholeNumber,
)
from accountable.api.schemas.contacts import ContactResponse
from accountable.application.read_models import OrganizationDetail


class OrganizationCreate(RequestModel):
    """A new organization."""

    name: str
    address: OptionalText = None
    business_type: OptionalText = None
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None
    average_revenue_5y_cents: WholeNumber | None = None
    average_employee_count_5y: WholeNumber | None = None


class OrganizationUpdate(OrganizationCreate):
    """Changes to an organization. Only the values sent are changed."""

    # Never used: it allows leaving the name out, while ``null`` is still refused.
    name: str = ""


class OrganizationResponse(ResponseModel):
    """An organization."""

    id: int
    name: str
    address: str | None
    business_type: str | None
    website: str | None
    industry: str | None
    notes: str | None
    average_revenue_5y_cents: int | None
    average_employee_count_5y: int | None
    created_at: datetime
    updated_at: datetime
    retired_at: datetime | None


class OrganizationDetailResponse(OrganizationResponse):
    """An organization with its contacts and deals."""

    contacts: list[ContactResponse]
    deals: list[DealSummaryResponse]

    @classmethod
    def of(cls, detail: OrganizationDetail) -> "OrganizationDetailResponse":
        """Build the response."""
        organization = OrganizationResponse.model_validate(detail.organization)
        return cls(
            **organization.model_dump(),
            contacts=[ContactResponse.of(contact) for contact in detail.contacts],
            deals=[DealSummaryResponse.model_validate(deal) for deal in detail.deals],
        )
