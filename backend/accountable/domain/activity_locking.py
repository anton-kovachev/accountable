"""When an activity can be added or edited.

This is worked out from the linked record as it is now, so restoring a record or
reopening a deal makes its activities editable again. Marking a follow-up done is
always allowed and so has no rule here.
"""

from accountable.domain.activity import Activity, ActivityKind
from accountable.domain.deal import Deal
from accountable.domain.errors import ConflictError
from accountable.domain.retirement import Archivable, check_editable, is_out_of_use


def accepts_activities(record: Archivable) -> bool:
    """Whether the record is an active organization or contact, or an open deal."""
    if is_out_of_use(record):
        return False
    return not isinstance(record, Deal) or record.stage.is_open


def check_accepts_activities(record: Archivable) -> None:
    """Refuse changes to the activities of a record that is closed to them.

    Raises:
        ConflictError: When the record is retired, cancelled, or a closed deal.
    """
    check_editable(record)
    if not accepts_activities(record):
        raise ConflictError("This deal is closed, so its activities cannot be changed.")


def can_edit(activity: Activity, record: Archivable) -> bool:
    """Whether the salesperson may change the activity linked to this record."""
    return activity.kind is ActivityKind.USER and accepts_activities(record)


def check_can_edit(activity: Activity, record: Archivable) -> None:
    """Refuse to edit an entry written by the app, or a locked one.

    Raises:
        ConflictError: When the activity cannot be edited.
    """
    if activity.kind is not ActivityKind.USER:
        raise ConflictError("Entries written by the app cannot be edited.")
    check_accepts_activities(record)
