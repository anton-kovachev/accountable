"""What every stored record has in common."""

from dataclasses import dataclass


@dataclass(frozen=True, kw_only=True)
class Record:
    """A stored record. The id is 0 until the record has been saved."""

    id: int = 0
