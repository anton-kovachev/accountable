"""A company the salesperson does business with."""

from dataclasses import dataclass
from datetime import datetime

from accountable.domain.errors import InvalidError
from accountable.domain.record import Record


@dataclass(frozen=True, kw_only=True)
class Organization(Record):
    """An organization. It is retired rather than deleted."""

    name: str
    address: str | None = None
    business_type: str | None = None
    website: str | None = None
    industry: str | None = None
    notes: str | None = None
    average_revenue_5y_cents: int | None = None
    average_employee_count_5y: int | None = None
    created_at: datetime
    updated_at: datetime
    retired_at: datetime | None = None

    def check(self) -> None:
        """Validate the values.

        Raises:
            InvalidError: When a value is missing or not allowed.
        """
        errors: dict[str, str] = {}
        if not self.name.strip():
            errors["name"] = "Enter a name."
        if self.average_revenue_5y_cents is not None and self.average_revenue_5y_cents < 0:
            errors["average_revenue_5y_cents"] = "Enter zero or more."
        if self.average_employee_count_5y is not None and self.average_employee_count_5y < 0:
            errors["average_employee_count_5y"] = "Enter zero or more."
        if errors:
            raise InvalidError(errors)
