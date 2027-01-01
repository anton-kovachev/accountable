"""Activity requests and responses."""

from datetime import UTC, date, datetime

from pydantic import AwareDatetime

from accountable.api.schemas.common import (
    OptionalText,
    RequestModel,
    ResponseModel,
    WholeNumber,
)
from accountable.application.read_models import ActivityView, RecordType
from accountable.domain.activity import ActivityKind, ActivityType


class ActivityCreate(RequestModel):
    """A new note, call, or email, linked to exactly one record."""

    organization_id: WholeNumber | None = None
    contact_id: WholeNumber | None = None
    deal_id: WholeNumber | None = None
    type: ActivityType
    description: str
    salesperson_name: OptionalText = None
    occurred_at: AwareDatetime | None = None
    follow_up_date: date | None = None


class ActivityUpdate(RequestModel):
    """Changes to an activity. Only the values sent are changed.

    The defaults of required values are never used; they allow leaving a value out,
    while an explicit ``null`` is still refused.
    """

    type: ActivityType = ActivityType.NOTE
    description: str = ""
    salesperson_name: str = ""
    occurred_at: AwareDatetime = datetime.min.replace(tzinfo=UTC)
    follow_up_date: date | None = None


class ActivityResponse(ResponseModel):
    """One entry of a timeline."""

    id: int
    kind: ActivityKind
    type: ActivityType | None
    salesperson_name: str
    record_type: RecordType
    record_id: int
    record_name: str
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    editable: bool

    @classmethod
    def of(cls, item: ActivityView) -> "ActivityResponse":
        """Build the response."""
        activity = item.activity
        return cls(
            id=activity.id,
            kind=activity.kind,
            type=activity.type,
            salesperson_name=activity.salesperson_name,
            record_type=item.record_type,
            record_id=item.record_id,
            record_name=item.record_name,
            description=activity.description,
            occurred_at=activity.occurred_at,
            follow_up_date=activity.follow_up_date,
            follow_up_done=activity.follow_up_done,
            editable=item.editable,
        )
