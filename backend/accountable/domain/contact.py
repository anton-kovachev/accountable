"""A person the salesperson deals with."""

import re
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.record import Record

EMAIL_PATTERN = re.compile(r"[^@\s]+@[^@\s.]+(\.[^@\s.]+)+")


class ContactStatus(StrEnum):
    """How far a contact has come. A lead is a contact with the lead status."""

    LEAD = "lead"
    QUALIFIED = "qualified"
    CUSTOMER = "customer"


def email_key(email: str) -> str:
    """The form in which email addresses are compared, so that capitals do not matter."""
    return email.strip().casefold()


@dataclass(frozen=True, kw_only=True)
class Contact(Record):
    """A contact. The organization is set on creation and never changes."""

    first_name: str
    last_name: str
    email: str
    phone: str | None = None
    occupation: str | None = None
    organization_id: int
    status: ContactStatus
    created_at: datetime
    updated_at: datetime
    retired_at: datetime | None = None

    @property
    def full_name(self) -> str:
        """First and last name together."""
        return f"{self.first_name} {self.last_name}"

    def check(self) -> None:
        """Validate the values. Uniqueness of the email is checked by the use case.

        Raises:
            InvalidError: When a value is missing or not allowed.
        """
        errors: dict[str, str] = {}
        if not self.first_name.strip():
            errors["first_name"] = "Enter a first name."
        if not self.last_name.strip():
            errors["last_name"] = "Enter a last name."
        if not self.email.strip():
            errors["email"] = "Enter an email address."
        elif not EMAIL_PATTERN.fullmatch(self.email.strip()):
            errors["email"] = "Enter a valid email address."
        if errors:
            raise InvalidError(errors)

    def check_same_organization(self, organization_id: int) -> None:
        """Refuse to move a contact to another organization.

        Raises:
            ConflictError: When the organization differs from the current one.
        """
        if organization_id != self.organization_id:
            raise ConflictError(
                "A contact's organization cannot change. Retire this contact and add them "
                "at the new organization."
            )
