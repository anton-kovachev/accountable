"""Reorder a card, change a deal's stage, or close it."""

from dataclasses import replace
from datetime import date

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import DealView
from accountable.application.use_cases.deal_common import (
    add_timeline_entry,
    load_editable,
    place_card,
    record_stage,
    view,
)
from accountable.domain.activity import ActivityKind
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.positioning import TOP, BeforeDeal
from accountable.domain.stage import DEFAULT_PROBABILITIES, Stage, moved_description


def move_deal(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    deal_id: int,
    stage: Stage,
    *,
    before: BeforeDeal = TOP,
    actual_value_cents: int | None = None,
    actual_close_date: date | None = None,
) -> DealView:
    """Move a deal's card.

    Within its column only the position changes. A new stage brings its default
    probability and is written to the history and the timeline, all in one transaction.

    Args:
        unit_of_work: Access to the data.
        clock: The source of dates.
        deal_id: The deal.
        stage: The column it goes to.
        before: Where in that column.
        actual_value_cents: Required when moving into Won.
        actual_close_date: For Won or Lost; today when left out.

    Raises:
        NotFoundError: When there is no such deal.
        ConflictError: When the deal is cancelled, or closed and leaving its column.
        InvalidError: When a value is missing or not allowed.
    """
    with unit_of_work() as work:
        deal = load_editable(work, deal_id)
        if stage is deal.stage:
            closing_values = {
                "actual_value_cents": actual_value_cents,
                "actual_close_date": actual_close_date,
            }
            extra = {
                name: "A reorder changes only the position."
                for name, value in closing_values.items()
                if value is not None
            }
            if extra:
                raise InvalidError(extra)
            result = view(work, clock, place_card(work, deal, before))
            work.commit()
            return result
        if not deal.stage.is_open:
            raise ConflictError("A closed deal cannot be moved. Reopen it first.")
        if not stage.is_open and actual_close_date is None:
            actual_close_date = clock.today()
        moved = replace(
            deal,
            stage=stage,
            probability=DEFAULT_PROBABILITIES[stage],
            actual_value_cents=actual_value_cents,
            actual_close_date=actual_close_date,
            updated_at=clock.now(),
        )
        moved.check(clock.today())
        moved = place_card(work, moved, before)
        record_stage(work, clock, moved, deal.stage)
        add_timeline_entry(
            work, clock, deal.id, ActivityKind.STAGE_CHANGE, moved_description(deal.stage, stage)
        )
        result = view(work, clock, moved)
        work.commit()
    return result
