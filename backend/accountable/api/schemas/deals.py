"""Deal requests and responses."""

from datetime import date, datetime

from accountable.api.schemas.common import (
    DealSummaryResponse,
    RequestModel,
    ResponseModel,
    WholeNumber,
)
from accountable.application.read_models import DealDetail, DealView
from accountable.domain.stage import Stage


class DealCreate(RequestModel):
    """A new deal."""

    sale_name: str
    organization_id: WholeNumber
    main_contact_id: WholeNumber
    stage: Stage = Stage.NEW
    forecast_value_cents: WholeNumber
    probability: WholeNumber | None = None
    expected_close_date: date
    actual_close_date: date | None = None
    actual_value_cents: WholeNumber | None = None


class DealUpdate(RequestModel):
    """Changes to a deal. Only the values sent are changed, and there is no stage.

    The defaults of required values are never used; they allow leaving a value out,
    while an explicit ``null`` is still refused.
    """

    sale_name: str = ""
    organization_id: WholeNumber = 0
    main_contact_id: WholeNumber = 0
    forecast_value_cents: WholeNumber = 0
    probability: WholeNumber = 0
    expected_close_date: date = date.min
    actual_close_date: date | None = None
    actual_value_cents: WholeNumber | None = None


class DealRestore(RequestModel):
    """What may be sent when restoring a deal."""

    main_contact_id: WholeNumber | None = None


class DealMove(RequestModel):
    """Where a card goes. Leaving ``before_deal_id`` out means the top of the column."""

    stage: Stage
    before_deal_id: WholeNumber | None = None
    actual_value_cents: WholeNumber | None = None
    actual_close_date: date | None = None


class DealReopen(RequestModel):
    """The open stage and new date of a reopened deal."""

    stage: Stage
    expected_close_date: date
    before_deal_id: WholeNumber | None = None


class DealResponse(DealSummaryResponse):
    """A deal with its names and what today's date says about it."""

    organization_name: str
    main_contact_name: str
    main_contact_retired: bool
    is_late: bool
    can_reopen: bool
    pipeline_position: int
    created_at: datetime
    updated_at: datetime

    @classmethod
    def of(cls, item: DealView) -> "DealResponse":
        """Build the response."""
        deal = item.deal
        return cls(
            **DealSummaryResponse.model_validate(deal).model_dump(),
            organization_name=item.organization_name,
            main_contact_name=item.main_contact_name,
            main_contact_retired=item.main_contact_retired,
            is_late=item.is_late,
            can_reopen=item.can_reopen,
            pipeline_position=deal.pipeline_position,
            created_at=deal.created_at,
            updated_at=deal.updated_at,
        )


class StageChangeResponse(ResponseModel):
    """One entry of the stage history."""

    id: int
    deal_id: int
    from_stage: Stage | None
    to_stage: Stage
    changed_at: datetime


class DealDetailResponse(DealResponse):
    """A deal with its stage history."""

    stage_history: list[StageChangeResponse]

    @classmethod
    def of_detail(cls, detail: DealDetail) -> "DealDetailResponse":
        """Build the response."""
        return cls(
            **DealResponse.of(detail.view).model_dump(),
            stage_history=[
                StageChangeResponse.model_validate(entry) for entry in detail.stage_history
            ],
        )
