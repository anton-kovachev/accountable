"""Everything on the landing page, worked out from the stored records."""

from collections.abc import Callable, Sequence
from datetime import date

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork, UnitOfWorkFactory
from accountable.application.read_models import (
    ActivityView,
    Dashboard,
    FollowUps,
    RecordType,
)
from accountable.application.use_cases.activity_common import linked_to, views
from accountable.domain.activity import Activity
from accountable.domain.funnel import funnel
from accountable.domain.metrics import headline_figures, lost_figures, monthly_wins
from accountable.domain.retirement import Archivable, is_out_of_use

RECENT_ENTRIES = 10


def _shown(work: UnitOfWork) -> list[Activity]:
    """Activities, leaving out those linked directly to a retired or cancelled record."""
    records: list[tuple[RecordType, Sequence[Archivable]]] = [
        (RecordType.ORGANIZATION, work.organizations.list_all()),
        (RecordType.CONTACT, work.contacts.list_all()),
        (RecordType.DEAL, work.deals.list_all()),
    ]
    hidden = {
        (record_type, record.id)
        for record_type, found in records
        for record in found
        if is_out_of_use(record)
    }
    return [a for a in work.activities.list_all() if linked_to(a) not in hidden]


def _follow_ups(work: UnitOfWork, activities: list[Activity], today: date) -> FollowUps:
    waiting = sorted(
        (
            (activity.follow_up_date, activity)
            for activity in activities
            if activity.follow_up_date is not None and not activity.follow_up_done
        ),
        key=lambda item: (item[0], item[1].occurred_at, item[1].id),
    )

    def group(belongs: Callable[[date], bool]) -> list[ActivityView]:
        return views(work, [activity for due, activity in waiting if belongs(due)])

    return FollowUps(
        overdue=group(lambda due: due < today),
        today=group(lambda due: due == today),
        upcoming=group(lambda due: due > today),
    )


def get_dashboard(unit_of_work: UnitOfWorkFactory, clock: Clock) -> Dashboard:
    """The dashboard as it looks today."""
    with unit_of_work() as work:
        today = clock.today()
        deals = work.deals.list_all()
        activities = _shown(work)
        recent = sorted(
            activities,
            key=lambda activity: (activity.occurred_at, activity.id),
            reverse=True,
        )[:RECENT_ENTRIES]
        return Dashboard(
            headline=headline_figures(deals, today),
            funnel=funnel(deals, work.stage_history.list_all()),
            lost=lost_figures(deals),
            months=monthly_wins(deals, today),
            follow_ups=_follow_ups(work, activities, today),
            recent_activity=views(work, recent),
        )
