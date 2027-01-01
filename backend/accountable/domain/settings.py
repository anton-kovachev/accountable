"""The salesperson's name and how long closed deals stay in view."""

from dataclasses import dataclass

from accountable.domain.errors import InvalidError

DEFAULT_RETENTION_DAYS = 30
DEFAULT_REOPENING_DAYS = 30


@dataclass(frozen=True, kw_only=True)
class Settings:
    """Application settings."""

    salesperson_name: str
    closed_deal_retention_days: int = DEFAULT_RETENTION_DAYS
    deal_reopening_days: int = DEFAULT_REOPENING_DAYS

    def check(self) -> None:
        """Validate the values.

        Raises:
            InvalidError: When a value is missing or not allowed.
        """
        errors: dict[str, str] = {}
        if not self.salesperson_name.strip():
            errors["salesperson_name"] = "Enter your name."
        if self.closed_deal_retention_days <= 0:
            errors["closed_deal_retention_days"] = "Enter a whole number of days, 1 or more."
        if self.deal_reopening_days <= 0:
            errors["deal_reopening_days"] = "Enter a whole number of days, 1 or more."
        if errors:
            raise InvalidError(errors)
