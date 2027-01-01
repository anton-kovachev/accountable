"""The sales funnel: how far deals got, taken from their stage history."""

from collections.abc import Sequence
from dataclasses import dataclass

from accountable.domain.deal import Deal
from accountable.domain.stage import OPEN_STAGES, Stage, StageChange

FUNNEL_STAGES = (*OPEN_STAGES, Stage.WON)


@dataclass(frozen=True)
class FunnelStep:
    """The deals that reached a stage. ``from_previous`` is a whole percentage."""

    stage: Stage
    count: int
    forecast_value_cents: int
    from_previous: int | None


def stage_reached(deal: Deal, history: Sequence[StageChange]) -> Stage:
    """The furthest funnel step a deal counts in.

    Only a deal that is Won now reaches Won. Any other reaches the highest open stage in
    its history, or New when it has none.

    Args:
        deal: The deal.
        history: That deal's stage history.
    """
    if deal.stage is Stage.WON:
        return Stage.WON
    been_in = [entry.to_stage for entry in history if entry.to_stage.is_open]
    return max(been_in, key=OPEN_STAGES.index, default=Stage.NEW)


def _percentage(part: int, whole: int) -> int | None:
    """``part`` as a whole percentage of ``whole``, rounded half up."""
    return (200 * part + whole) // (2 * whole) if whole else None


def funnel(deals: Sequence[Deal], history: Sequence[StageChange]) -> list[FunnelStep]:
    """A step for each stage from New to Won. Cancelled deals are left out."""
    by_deal: dict[int, list[StageChange]] = {}
    for entry in history:
        by_deal.setdefault(entry.deal_id, []).append(entry)
    reached = [
        (FUNNEL_STAGES.index(stage_reached(deal, by_deal.get(deal.id, []))), deal)
        for deal in deals
        if deal.cancelled_at is None
    ]

    steps: list[FunnelStep] = []
    for index, stage in enumerate(FUNNEL_STAGES):
        in_step = [deal for furthest, deal in reached if furthest >= index]
        steps.append(
            FunnelStep(
                stage=stage,
                count=len(in_step),
                forecast_value_cents=sum(deal.forecast_value_cents for deal in in_step),
                from_previous=_percentage(len(in_step), steps[-1].count) if steps else None,
            )
        )
    return steps
