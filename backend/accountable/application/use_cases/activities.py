"""Add and edit activities, and mark follow-ups done."""

from collections.abc import Mapping
from dataclasses import replace
from typing import Any

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork, UnitOfWorkFactory
from accountable.application.read_models import ActivityView
from accountable.application.use_cases.activity_common import find_record, linked_to, view
from accountable.application.use_cases.common import require
from accountable.application.use_cases.deal_common import current_settings
from accountable.domain.activity import Activity, ActivityKind
from accountable.domain.activity_locking import check_accepts_activities, check_can_edit
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.retirement import Archivable

KIND = "activity"


def _record_of(work: UnitOfWork, activity: Activity) -> Archivable:
    record_type, record_id = linked_to(activity)
    record = find_record(work, record_type, record_id)
    if record is None:
        raise InvalidError({f"{record_type}_id": f"Choose an existing {record_type}."})
    return record


def add_activity(
    unit_of_work: UnitOfWorkFactory, clock: Clock, values: Mapping[str, Any]
) -> ActivityView:
    """Log a note, call, or email against one record.

    Args:
        unit_of_work: Access to the data.
        clock: The source of dates.
        values: The activity's values. ``occurred_at`` defaults to now, and
            ``salesperson_name`` to the name in the settings.

    Raises:
        InvalidError: When a value is missing or not allowed.
        ConflictError: When the record is retired, cancelled, or a closed deal.
    """
    given = {name: value for name, value in values.items() if value is not None}
    now = clock.now()
    given.setdefault("occurred_at", now)
    with unit_of_work() as work:
        given.setdefault("salesperson_name", current_settings(work).salesperson_name)
        activity = Activity(**given, kind=ActivityKind.USER, created_at=now, updated_at=now)
        activity.check(clock.local_date(activity.occurred_at))
        check_accepts_activities(_record_of(work, activity))
        result = view(work, work.activities.add(activity))
        work.commit()
    return result


def update_activity(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    activity_id: int,
    changes: Mapping[str, Any],
) -> ActivityView:
    """Change the given values of an activity. Its linked record stays the same.

    A follow-up moved to another date is to be done again.

    Raises:
        NotFoundError: When there is no such activity.
        ConflictError: When the app wrote it, or it is locked.
        InvalidError: When a value is missing or not allowed.
    """
    with unit_of_work() as work:
        activity = require(work.activities, activity_id, KIND)
        check_can_edit(activity, _record_of(work, activity))
        changed = replace(activity, **changes, updated_at=clock.now())
        if changed.follow_up_date != activity.follow_up_date:
            changed = replace(changed, follow_up_done=False)
        changed.check(clock.local_date(changed.occurred_at))
        work.activities.update(changed)
        result = view(work, changed)
        work.commit()
    return result


def complete_follow_up(
    unit_of_work: UnitOfWorkFactory, clock: Clock, activity_id: int
) -> ActivityView:
    """Mark a follow-up done. This is allowed on a locked activity too.

    Raises:
        NotFoundError: When there is no such activity.
        ConflictError: When the activity has no follow-up.
    """
    with unit_of_work() as work:
        activity = require(work.activities, activity_id, KIND)
        if activity.follow_up_date is None:
            raise ConflictError("This activity has no follow-up.")
        if not activity.follow_up_done:
            activity = replace(activity, follow_up_done=True, updated_at=clock.now())
            work.activities.update(activity)
        result = view(work, activity)
        work.commit()
    return result
