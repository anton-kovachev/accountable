"""``/api/activities``: timelines and follow-ups."""

from typing import Annotated

from fastapi import APIRouter, Query

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.activities import ActivityCreate, ActivityResponse, ActivityUpdate
from accountable.api.schemas.common import LARGEST_NUMBER, RecordId
from accountable.application.read_models import RecordType
from accountable.application.use_cases import activities, timeline

router = APIRouter(prefix="/api/activities", tags=["activities"])


@router.get("")
def list_activities(
    services: ServicesDep,
    record_type: RecordType,
    record_id: Annotated[int, Query(ge=1, le=LARGEST_NUMBER)],
) -> list[ActivityResponse]:
    """A record's timeline, newest first."""
    found = timeline.get_timeline(services.unit_of_work, record_type, record_id)
    return [ActivityResponse.of(item) for item in found]


@router.post("", status_code=201)
def add_activity(services: ServicesDep, body: ActivityCreate) -> ActivityResponse:
    """Log a note, call, or email."""
    return ActivityResponse.of(
        activities.add_activity(services.unit_of_work, services.clock, body.model_dump())
    )


@router.patch("/{activity_id}")
def update_activity(
    services: ServicesDep, activity_id: RecordId, body: ActivityUpdate
) -> ActivityResponse:
    """Change an activity that is not locked."""
    changes = body.model_dump(exclude_unset=True)
    return ActivityResponse.of(
        activities.update_activity(services.unit_of_work, services.clock, activity_id, changes)
    )


@router.post("/{activity_id}/complete-follow-up")
def complete_follow_up(services: ServicesDep, activity_id: RecordId) -> ActivityResponse:
    """Mark the follow-up done."""
    return ActivityResponse.of(
        activities.complete_follow_up(services.unit_of_work, services.clock, activity_id)
    )
