"""Something that happened, or needs to happen, with a record."""

from dataclasses import dataclass
from datetime import date, datetime
from enum import StrEnum

from accountable.domain.errors import InvalidError
from accountable.domain.record import Record


class ActivityKind(StrEnum):
    """Who wrote the entry: the salesperson, or the app on a change of stage."""

    USER = "user"
    STAGE_CHANGE = "stage_change"
    REOPENED = "reopened"


class ActivityType(StrEnum):
    """The kind of contact the salesperson logged."""

    NOTE = "note"
    CALL = "call"
    EMAIL = "email"


@dataclass(frozen=True, kw_only=True)
class Activity(Record):
    """An activity, linked to exactly one organization, contact, or deal."""

    kind: ActivityKind
    type: ActivityType | None = None
    salesperson_name: str
    organization_id: int | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    description: str
    occurred_at: datetime
    follow_up_date: date | None = None
    follow_up_done: bool = False
    created_at: datetime
    updated_at: datetime

    def check(self, happened_on: date) -> None:
        """Validate the values.

        Args:
            happened_on: The local date on which the activity happened.

        Raises:
            InvalidError: When a value is missing or not allowed.
        """
        errors: dict[str, str] = {}
        links = (self.organization_id, self.contact_id, self.deal_id)
        if sum(link is not None for link in links) != 1:
            errors["record"] = "Link the activity to one organization, contact, or deal."
        if self.kind is ActivityKind.USER and self.type is None:
            errors["type"] = "Choose note, call, or email."
        if self.kind is not ActivityKind.USER and self.type is not None:
            errors["type"] = "Entries written by the app have no type."
        if not self.salesperson_name.strip():
            errors["salesperson_name"] = "Enter the salesperson's name."
        if not self.description.strip():
            errors["description"] = "Enter a description."
        if self.follow_up_date is not None and self.follow_up_date < happened_on:
            errors["follow_up_date"] = "The follow-up cannot be before the activity."
        if errors:
            raise InvalidError(errors)
