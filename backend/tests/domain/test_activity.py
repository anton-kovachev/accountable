"""BE-20: the rules an activity's values must meet, and who may edit it."""

from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest

from accountable.domain.activity import Activity, ActivityKind, ActivityType
from accountable.domain.activity_locking import can_edit, check_can_edit
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.organization import Organization

NOW = datetime(2026, 6, 17, 12, tzinfo=UTC)
HAPPENED_ON = date(2026, 6, 17)


def activity(**values: Any) -> Activity:
    given: dict[str, Any] = {
        "kind": ActivityKind.USER,
        "type": ActivityType.NOTE,
        "salesperson_name": "Sam Carter",
        "organization_id": 1,
        "description": "Met at the trade fair.",
        "occurred_at": NOW,
        "created_at": NOW,
        "updated_at": NOW,
        **values,
    }
    return Activity(**given)


def refused_fields(**values: Any) -> set[str]:
    with pytest.raises(InvalidError) as refused:
        activity(**values).check(HAPPENED_ON)
    return set(refused.value.fields)


@pytest.mark.parametrize(
    "links",
    [
        {"organization_id": None},
        {"contact_id": 2},
        {"deal_id": 3},
        {"contact_id": 2, "deal_id": 3},
    ],
)
def test_be20_an_activity_is_linked_to_exactly_one_record(links: dict[str, Any]) -> None:
    assert refused_fields(**links) == {"record"}


@pytest.mark.parametrize("name", ["contact_id", "deal_id"])
def test_be20_any_one_kind_of_record_will_do(name: str) -> None:
    activity(organization_id=None, **{name: 2}).check(HAPPENED_ON)


def test_be20_a_follow_up_is_on_or_after_the_day_the_activity_happened() -> None:
    day_before = HAPPENED_ON - timedelta(days=1)

    assert refused_fields(follow_up_date=day_before) == {"follow_up_date"}
    activity(follow_up_date=HAPPENED_ON).check(HAPPENED_ON)


@pytest.mark.parametrize("kind", [ActivityKind.STAGE_CHANGE, ActivityKind.REOPENED])
def test_be20_entries_written_by_the_app_cannot_be_edited(kind: ActivityKind) -> None:
    record = Organization(name="Northwind", created_at=NOW, updated_at=NOW)
    entry = activity(kind=kind, type=None)

    assert not can_edit(entry, record)
    with pytest.raises(ConflictError, match="written by the app"):
        check_can_edit(entry, record)
