"""``/api/deals``, including moving and reopening."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.common import RecordId
from accountable.api.schemas.deals import (
    DealCreate,
    DealDetailResponse,
    DealMove,
    DealReopen,
    DealResponse,
    DealRestore,
    DealUpdate,
)
from accountable.application.use_cases import deals, move_deal, reopen_deal
from accountable.domain.positioning import TOP, BeforeDeal
from accountable.domain.stage import Stage

router = APIRouter(prefix="/api/deals", tags=["deals"])


def _before(body: DealMove | DealReopen) -> BeforeDeal:
    """Left out means the top of the column, while ``null`` means the bottom."""
    return body.before_deal_id if "before_deal_id" in body.model_fields_set else TOP


@router.get("")
def list_deals(
    services: ServicesDep,
    search: str = "",
    stage: Stage | None = None,
    include_cancelled: bool = False,
) -> list[DealResponse]:
    """Deals, optionally searched and filtered by stage."""
    found = deals.list_deals(
        services.unit_of_work, services.clock, search, stage, include_cancelled
    )
    return [DealResponse.of(item) for item in found]


@router.post("", status_code=201)
def create_deal(services: ServicesDep, body: DealCreate) -> DealResponse:
    """Add a deal."""
    return DealResponse.of(
        deals.create_deal(services.unit_of_work, services.clock, body.model_dump())
    )


@router.get("/{deal_id}")
def get_deal(services: ServicesDep, deal_id: RecordId) -> DealDetailResponse:
    """A deal with its stage history."""
    detail = deals.get_deal(services.unit_of_work, services.clock, deal_id)
    return DealDetailResponse.of_detail(detail)


@router.patch("/{deal_id}")
def update_deal(services: ServicesDep, deal_id: RecordId, body: DealUpdate) -> DealResponse:
    """Change a deal, but not its stage."""
    changes = body.model_dump(exclude_unset=True)
    return DealResponse.of(
        deals.update_deal(services.unit_of_work, services.clock, deal_id, changes)
    )


@router.post("/{deal_id}/cancel")
def cancel_deal(services: ServicesDep, deal_id: RecordId) -> DealResponse:
    """Cancel a deal."""
    return DealResponse.of(deals.cancel_deal(services.unit_of_work, services.clock, deal_id))


@router.post("/{deal_id}/restore")
def restore_deal(
    services: ServicesDep, deal_id: RecordId, body: DealRestore | None = None
) -> DealResponse:
    """Restore a cancelled deal."""
    contact_id = body.main_contact_id if body else None
    return DealResponse.of(
        deals.restore_deal(services.unit_of_work, services.clock, deal_id, contact_id)
    )


@router.post("/{deal_id}/move")
def move(services: ServicesDep, deal_id: RecordId, body: DealMove) -> DealResponse:
    """Reorder a card, change its stage, or close the deal."""
    return DealResponse.of(
        move_deal.move_deal(
            services.unit_of_work,
            services.clock,
            deal_id,
            body.stage,
            before=_before(body),
            actual_value_cents=body.actual_value_cents,
            actual_close_date=body.actual_close_date,
        )
    )


@router.post("/{deal_id}/reopen")
def reopen(services: ServicesDep, deal_id: RecordId, body: DealReopen) -> DealResponse:
    """Reopen a closed deal."""
    return DealResponse.of(
        reopen_deal.reopen_deal(
            services.unit_of_work,
            services.clock,
            deal_id,
            body.stage,
            body.expected_close_date,
            before=_before(body),
        )
    )
