"""The computer's clock and local time zone."""

from collections.abc import Callable
from datetime import UTC, date, datetime, time, tzinfo


def _utc_now() -> datetime:
    return datetime.now(UTC)


class SystemClock:
    """Tells the time. Tests pass their own moment and time zone."""

    def __init__(
        self, utc_now: Callable[[], datetime] = _utc_now, zone: tzinfo | None = None
    ) -> None:
        """Create the clock.

        Args:
            utc_now: Returns the current moment with its time zone.
            zone: The local time zone; the computer's own when left out.
        """
        self._utc_now = utc_now
        self._zone = zone

    def now(self) -> datetime:
        """The current moment, in UTC."""
        return self._utc_now().astimezone(UTC)

    def today(self) -> date:
        """The local date."""
        return self.local_date(self.now())

    def local_date(self, moment: datetime) -> date:
        """The local date of a moment."""
        return moment.astimezone(self._zone).date()

    def moment(self, day: date, at: time) -> datetime:
        """The moment, in UTC, of a local date and time."""
        # Without a zone, astimezone reads the value as the computer's local time.
        local = datetime.combine(day, at, tzinfo=self._zone)
        return local.astimezone(UTC)
