"""BE-05: "today" and month boundaries follow local time."""

import time as system_time
from collections.abc import Iterator
from datetime import UTC, date, datetime, time, timedelta, timezone

import pytest

from accountable.infrastructure.clock import SystemClock

AHEAD = timezone(timedelta(hours=10))
BEHIND = timezone(timedelta(hours=-7))


def stopped_at(moment: datetime, zone: timezone | None = None) -> SystemClock:
    return SystemClock(utc_now=lambda: moment, zone=zone)


@pytest.mark.parametrize(
    ("moment", "zone", "today"),
    [
        (datetime(2026, 6, 30, 20, tzinfo=UTC), AHEAD, date(2026, 7, 1)),
        (datetime(2026, 7, 1, 3, tzinfo=UTC), BEHIND, date(2026, 6, 30)),
        (datetime(2026, 12, 31, 23, tzinfo=UTC), AHEAD, date(2027, 1, 1)),
    ],
)
def test_today_is_the_local_date(moment: datetime, zone: timezone, today: date) -> None:
    clock = stopped_at(moment, zone)

    assert clock.today() == today
    assert clock.now() == moment


@pytest.mark.parametrize("zone", [AHEAD, BEHIND])
def test_both_ends_of_a_local_day_stay_on_that_day(zone: timezone) -> None:
    clock = SystemClock(zone=zone)
    first_of_month = date(2026, 7, 1)

    for at in (time(0), time(23, 59, 59)):
        moment = clock.moment(first_of_month, at)

        assert moment.utcoffset() == timedelta(0)
        assert clock.local_date(moment) == first_of_month


@pytest.fixture
def computer_zone(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """Set the computer's time zone to 10 hours ahead of UTC."""
    if not hasattr(system_time, "tzset"):
        pytest.skip("The time zone cannot be changed from Python on Windows.")
    # POSIX zone names give the offset with the opposite sign.
    monkeypatch.setenv("TZ", "TEST-10")
    system_time.tzset()
    yield
    monkeypatch.undo()
    system_time.tzset()


@pytest.mark.usefixtures("computer_zone")
def test_the_computer_zone_is_used_by_default() -> None:
    clock = stopped_at(datetime(2026, 6, 30, 20, tzinfo=UTC))

    assert clock.today() == date(2026, 7, 1)
    assert clock.moment(date(2026, 7, 1), time(0)) == datetime(2026, 6, 30, 14, tzinfo=UTC)
