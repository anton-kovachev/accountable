"""One interface for each kind of record."""

from typing import Protocol

from accountable.domain.activity import Activity
from accountable.domain.contact import Contact
from accountable.domain.deal import Deal
from accountable.domain.organization import Organization
from accountable.domain.record import Record
from accountable.domain.settings import Settings
from accountable.domain.stage import StageChange


class Repository[T: Record](Protocol):
    """Stored records of one kind. There is no deletion of a single record."""

    def get(self, record_id: int) -> T | None:
        """The record with this id, if there is one."""

    def list_all(self) -> list[T]:
        """Every record, in the order they were added."""

    def add(self, record: T) -> T:
        """Save a new record and return it with its id."""

    def update(self, record: T) -> None:
        """Save changes to an existing record."""

    def delete_all(self) -> None:
        """Remove every record; used only to reset the data."""


class OrganizationRepository(Repository[Organization], Protocol):
    """Stored organizations."""


class ContactRepository(Repository[Contact], Protocol):
    """Stored contacts."""


class DealRepository(Repository[Deal], Protocol):
    """Stored deals."""


class StageHistoryRepository(Repository[StageChange], Protocol):
    """Stored stage history."""


class ActivityRepository(Repository[Activity], Protocol):
    """Stored activities."""


class SettingsRepository(Protocol):
    """The one set of settings."""

    def get(self) -> Settings | None:
        """The settings, or nothing in a new database."""

    def save(self, settings: Settings) -> None:
        """Store the settings, replacing any there are."""

    def delete_all(self) -> None:
        """Remove the settings; used only to reset the data."""
