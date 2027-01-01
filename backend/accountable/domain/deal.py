"""A potential sale."""

from dataclasses import dataclass
from datetime import date, datetime

from accountable.domain.contact import Contact
from accountable.domain.errors import InvalidError
from accountable.domain.record import Record
from accountable.domain.stage import Stage


@dataclass(frozen=True, kw_only=True)
class Deal(Record):
    """A deal. It is cancelled rather than deleted."""

    sale_name: str
    organization_id: int
    main_contact_id: int
    stage: Stage
    forecast_value_cents: int
    probability: int
    expected_close_date: date
    actual_close_date: date | None = None
    actual_value_cents: int | None = None
    pipeline_position: int = 0
    created_at: datetime
    updated_at: datetime
    cancelled_at: datetime | None = None

    def check(self, today: date) -> None:
        """Validate the values.

        Args:
            today: The local date; a deal cannot have closed after it.

        Raises:
            InvalidError: When a value is missing or not allowed.
        """
        errors: dict[str, str] = {}
        if not self.sale_name.strip():
            errors["sale_name"] = "Enter a sale name."
        if self.forecast_value_cents < 0:
            errors["forecast_value_cents"] = "Enter zero or more."
        if not 0 <= self.probability <= 100:  # noqa: PLR2004
            errors["probability"] = "Enter a whole number from 0 to 100."
        errors.update(self._closing_errors(today))
        if errors:
            raise InvalidError(errors)

    def check_main_contact(self, contact: Contact) -> None:
        """Require the main contact to belong to the deal's organization.

        Raises:
            InvalidError: When the contact belongs to another organization.
        """
        if contact.organization_id != self.organization_id:
            raise InvalidError({"main_contact_id": "Choose a contact of this organization."})

    def _closing_errors(self, today: date) -> dict[str, str]:
        errors: dict[str, str] = {}
        if self.stage.is_open:
            if self.actual_close_date is not None:
                errors["actual_close_date"] = "An open deal has no actual close date."
        elif self.actual_close_date is None:
            errors["actual_close_date"] = "Enter the date the deal closed."
        elif self.actual_close_date > today:
            errors["actual_close_date"] = "The close date cannot be in the future."

        if self.stage is not Stage.WON:
            if self.actual_value_cents is not None:
                errors["actual_value_cents"] = "Only a won deal has an actual value."
        elif self.actual_value_cents is None:
            errors["actual_value_cents"] = "Enter the actual value."
        elif self.actual_value_cents < 0:
            errors["actual_value_cents"] = "Enter zero or more."
        return errors
