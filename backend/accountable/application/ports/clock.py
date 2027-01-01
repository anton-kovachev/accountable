"""The only source of dates and times."""

from datetime import date, datetime, time
from typing import Protocol


class Clock(Protocol):
    """Event times are UTC; dates follow the local time of the computer."""

    def now(self) -> datetime:
        """The current moment, in UTC."""

    def today(self) -> date:
        """The local date."""

    def local_date(self, moment: datetime) -> date:
        """The local date of a moment."""

    def moment(self, day: date, at: time) -> datetime:
        """The moment, in UTC, of a local date and time."""
