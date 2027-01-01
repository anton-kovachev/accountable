"""The activities shown for an organization, contact, or deal."""

from accountable.application.ports.unit_of_work import UnitOfWork, UnitOfWorkFactory
from accountable.application.read_models import ActivityView, RecordType
from accountable.application.use_cases.activity_common import find_record, views
from accountable.domain.activity import Activity
from accountable.domain.errors import NotFoundError


def _belonging(
    work: UnitOfWork, record_type: RecordType, record_id: int
) -> set[tuple[RecordType, int]]:
    """The record, and the records whose activities roll up into its timeline."""
    records = {(record_type, record_id)}
    if record_type is RecordType.CONTACT:
        records |= {
            (RecordType.DEAL, deal.id)
            for deal in work.deals.list_all()
            if deal.main_contact_id == record_id
        }
    elif record_type is RecordType.ORGANIZATION:
        records |= {
            (RecordType.CONTACT, contact.id)
            for contact in work.contacts.list_all()
            if contact.organization_id == record_id
        }
        records |= {
            (RecordType.DEAL, deal.id)
            for deal in work.deals.list_all()
            if deal.organization_id == record_id
        }
    return records


def get_timeline(
    unit_of_work: UnitOfWorkFactory, record_type: RecordType, record_id: int
) -> list[ActivityView]:
    """A record's activities with those rolled up into it, newest first.

    Raises:
        NotFoundError: When there is no such record.
    """
    with unit_of_work() as work:
        if find_record(work, record_type, record_id) is None:
            raise NotFoundError(f"There is no {record_type} with id {record_id}.")
        wanted = _belonging(work, record_type, record_id)

        def is_wanted(activity: Activity) -> bool:
            # An activity has exactly one link, so it can only be listed once.
            return bool(
                wanted
                & {
                    (RecordType.ORGANIZATION, activity.organization_id),
                    (RecordType.CONTACT, activity.contact_id),
                    (RecordType.DEAL, activity.deal_id),
                }
            )

        found = sorted(
            filter(is_wanted, work.activities.list_all()),
            key=lambda activity: (activity.occurred_at, activity.id),
            reverse=True,
        )
        return views(work, found)
