"""When records may be retired, changed, or chosen."""

from collections.abc import Iterable

from accountable.domain.contact import Contact
from accountable.domain.deal import Deal
from accountable.domain.errors import Blocker, ConflictError
from accountable.domain.organization import Organization

Archivable = Organization | Contact | Deal


def is_out_of_use(record: Archivable) -> bool:
    """Whether the record is retired (or, for a deal, cancelled) and cannot be chosen."""
    if isinstance(record, Deal):
        return record.cancelled_at is not None
    return record.retired_at is not None


def check_can_retire(name: str, linked_deals: Iterable[Deal]) -> None:
    """Refuse to retire a record that open deals depend on.

    Args:
        name: The record's name, for the message.
        linked_deals: The deals of the organization, or those the contact is main contact of.

    Raises:
        ConflictError: Listing the open deals. Cancelled deals block nothing.
    """
    blockers = [
        Blocker(deal.id, deal.sale_name)
        for deal in linked_deals
        if deal.stage.is_open and deal.cancelled_at is None
    ]
    if blockers:
        raise ConflictError(f"{name} cannot be retired while there are open deals.", blockers)


def check_editable(record: Archivable) -> None:
    """A retired or cancelled record is read-only until restored.

    Raises:
        ConflictError: When the record is retired or cancelled.
    """
    if not is_out_of_use(record):
        return
    if isinstance(record, Deal):
        raise ConflictError("This deal is cancelled. Restore it before changing it.")
    kind = "organization" if isinstance(record, Organization) else "contact"
    raise ConflictError(f"This {kind} is retired. Restore it before changing it.")
