"""The fixed pipeline stages and the history of a deal's moves between them."""

from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from accountable.domain.record import Record


class Stage(StrEnum):
    """Stages in pipeline order."""

    NEW = "new"
    QUALIFIED = "qualified"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    WON = "won"
    LOST = "lost"

    @property
    def label(self) -> str:
        """The name shown to the salesperson."""
        return self.value.capitalize()

    @property
    def is_open(self) -> bool:
        """Whether a deal at this stage is still being worked on."""
        return self in OPEN_STAGES


OPEN_STAGES = (Stage.NEW, Stage.QUALIFIED, Stage.PROPOSAL, Stage.NEGOTIATION)

DEFAULT_PROBABILITIES = {
    Stage.NEW: 10,
    Stage.QUALIFIED: 25,
    Stage.PROPOSAL: 50,
    Stage.NEGOTIATION: 75,
    Stage.WON: 100,
    Stage.LOST: 0,
}


@dataclass(frozen=True, kw_only=True)
class StageChange(Record):
    """One entry of a deal's stage history. ``from_stage`` is empty when the deal is created."""

    deal_id: int
    from_stage: Stage | None
    to_stage: Stage
    changed_at: datetime


def moved_description(from_stage: Stage, to_stage: Stage) -> str:
    """The timeline text for a stage change."""
    return f"Moved from {from_stage.label} to {to_stage.label}"


def reopened_description(from_stage: Stage, to_stage: Stage) -> str:
    """The timeline text for reopening a deal."""
    return f"Reopened from {from_stage.label} to {to_stage.label}"
