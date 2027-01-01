"""What the activity use cases share: the linked record and the views handed back."""

from collections.abc import Sequence

from accountable.application.ports.unit_of_work import UnitOfWork
from accountable.application.read_models import ActivityView, RecordType
from accountable.domain.activity import Activity
from accountable.domain.activity_locking import can_edit
from accountable.domain.retirement import Archivable


def linked_to(activity: Activity) -> tuple[RecordType, int]:
    """The kind and id of the one record an activity belongs to."""
    if activity.deal_id is not None:
        return RecordType.DEAL, activity.deal_id
    if activity.contact_id is not None:
        return RecordType.CONTACT, activity.contact_id
    if activity.organization_id is not None:
        return RecordType.ORGANIZATION, activity.organization_id
    raise RuntimeError(f"Activity {activity.id} is linked to nothing.")


def find_record(work: UnitOfWork, record_type: RecordType, record_id: int) -> Archivable | None:
    """The organization, contact, or deal with this id, if there is one."""
    if record_type is RecordType.DEAL:
        return work.deals.get(record_id)
    if record_type is RecordType.CONTACT:
        return work.contacts.get(record_id)
    return work.organizations.get(record_id)


def views(work: UnitOfWork, activities: Sequence[Activity]) -> list[ActivityView]:
    """Activities with the name of their record and whether they can be edited."""
    records: dict[RecordType, dict[int, tuple[str, Archivable]]] = {
        RecordType.ORGANIZATION: {o.id: (o.name, o) for o in work.organizations.list_all()},
        RecordType.CONTACT: {c.id: (c.full_name, c) for c in work.contacts.list_all()},
        RecordType.DEAL: {d.id: (d.sale_name, d) for d in work.deals.list_all()},
    }
    result = []
    for activity in activities:
        record_type, record_id = linked_to(activity)
        name, record = records[record_type][record_id]
        result.append(
            ActivityView(
                activity=activity,
                record_type=record_type,
                record_id=record_id,
                record_name=name,
                editable=can_edit(activity, record),
            )
        )
    return result


def view(work: UnitOfWork, activity: Activity) -> ActivityView:
    """One activity with what is shown beside it."""
    return views(work, [activity])[0]
