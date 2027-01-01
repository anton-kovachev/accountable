"""``/api/organizations``."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.common import RecordId
from accountable.api.schemas.organizations import (
    OrganizationCreate,
    OrganizationDetailResponse,
    OrganizationResponse,
    OrganizationUpdate,
)
from accountable.application.use_cases import organizations
from accountable.domain.organization import Organization

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationResponse])
def list_organizations(
    services: ServicesDep, search: str = "", include_retired: bool = False
) -> list[Organization]:
    """Organizations, optionally searched."""
    return organizations.list_organizations(services.unit_of_work, search, include_retired)


@router.post("", status_code=201, response_model=OrganizationResponse)
def create_organization(services: ServicesDep, body: OrganizationCreate) -> Organization:
    """Add an organization."""
    return organizations.create_organization(
        services.unit_of_work, services.clock, body.model_dump()
    )


@router.get("/{organization_id}")
def get_organization(
    services: ServicesDep,
    organization_id: RecordId,
    include_retired: bool = False,
    include_cancelled: bool = False,
) -> OrganizationDetailResponse:
    """An organization with its contacts and deals."""
    detail = organizations.get_organization(
        services.unit_of_work, organization_id, include_retired, include_cancelled
    )
    return OrganizationDetailResponse.of(detail)


@router.patch("/{organization_id}", response_model=OrganizationResponse)
def update_organization(
    services: ServicesDep, organization_id: RecordId, body: OrganizationUpdate
) -> Organization:
    """Change an organization."""
    return organizations.update_organization(
        services.unit_of_work,
        services.clock,
        organization_id,
        body.model_dump(exclude_unset=True),
    )


@router.post("/{organization_id}/retire", response_model=OrganizationResponse)
def retire_organization(services: ServicesDep, organization_id: RecordId) -> Organization:
    """Retire an organization."""
    return organizations.retire_organization(services.unit_of_work, services.clock, organization_id)


@router.post("/{organization_id}/restore", response_model=OrganizationResponse)
def restore_organization(services: ServicesDep, organization_id: RecordId) -> Organization:
    """Restore a retired organization."""
    return organizations.restore_organization(
        services.unit_of_work, services.clock, organization_id
    )
