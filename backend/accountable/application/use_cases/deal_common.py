"""What the deal use cases share: card order, history, and the views handed back."""

from collections.abc import Sequence
from dataclasses import replace

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWork
from accountable.application.read_models import DealView
from accountable.application.use_cases.common import require
from accountable.domain.activity import Activity, ActivityKind
from accountable.domain.deal import Deal
from accountable.domain.deal_dates import can_reopen, is_late
from accountable.domain.positioning import TOP, BeforeDeal, place
from accountable.domain.retirement import check_editable
from accountable.domain.settings import Settings
from accountable.domain.stage import Stage, StageChange

KIND = "deal"


def current_settings(work: UnitOfWork) -> Settings:
    """The stored settings, which seeding always provides."""
    settings = work.settings.get()
    if settings is None:
        raise RuntimeError("The database has no settings. Run npm run seed.")
    return settings


def views(work: UnitOfWork, clock: Clock, deals: Sequence[Deal]) -> list[DealView]:
    """Deals with the names and dates-based facts shown beside them."""
    organizations = {o.id: o for o in work.organizations.list_all()}
    contacts = {c.id: c for c in work.contacts.list_all()}
    today = clock.today()
    reopening_days = current_settings(work).deal_reopening_days
    return [
        DealView(
            deal=deal,
            organization_name=organizations[deal.organization_id].name,
            main_contact_name=contacts[deal.main_contact_id].full_name,
            main_contact_retired=contacts[deal.main_contact_id].retired_at is not None,
            is_late=is_late(deal, today),
            can_reopen=can_reopen(deal, today, reopening_days),
        )
        for deal in deals
    ]


def view(work: UnitOfWork, clock: Clock, deal: Deal) -> DealView:
    """One deal with what is shown beside it."""
    return views(work, clock, [deal])[0]


def place_card(work: UnitOfWork, deal: Deal, before: BeforeDeal = TOP) -> Deal:
    """Put a deal into its stage's column and renumber the cards there.

    The deal and the others that move are saved; cancelled deals hold no place.

    Raises:
        InvalidError: When the card named by ``before`` is not in the column.
    """
    column = sorted(
        (
            other
            for other in work.deals.list_all()
            if other.stage is deal.stage and other.cancelled_at is None
        ),
        key=lambda other: (other.pipeline_position, other.id),
    )
    order = place([other.id for other in column], deal.id, before)
    for other in column:
        position = order.index(other.id)
        if other.id != deal.id and other.pipeline_position != position:
            work.deals.update(replace(other, pipeline_position=position))
    placed = replace(deal, pipeline_position=order.index(deal.id))
    work.deals.update(placed)
    return placed


def record_stage(
    work: UnitOfWork, clock: Clock, deal: Deal, from_stage: Stage | None = None
) -> None:
    """Write the history entry for a deal's current stage. There is none before creation."""
    work.stage_history.add(
        StageChange(
            deal_id=deal.id, from_stage=from_stage, to_stage=deal.stage, changed_at=clock.now()
        )
    )


def add_timeline_entry(
    work: UnitOfWork, clock: Clock, deal_id: int, kind: ActivityKind, description: str
) -> None:
    """Write the entry the app adds to a deal's timeline on a change of stage."""
    now = clock.now()
    entry = Activity(
        kind=kind,
        salesperson_name=current_settings(work).salesperson_name,
        deal_id=deal_id,
        description=description,
        occurred_at=now,
        created_at=now,
        updated_at=now,
    )
    entry.check(clock.today())
    work.activities.add(entry)


def load_editable(work: UnitOfWork, deal_id: int) -> Deal:
    """A deal that may be changed.

    Raises:
        NotFoundError: When there is no such deal.
        ConflictError: When it is cancelled.
    """
    deal = require(work.deals, deal_id, KIND)
    check_editable(deal)
    return deal
