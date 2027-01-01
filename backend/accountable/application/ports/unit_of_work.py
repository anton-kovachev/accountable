"""One transaction over all the repositories."""

from collections.abc import Callable
from types import TracebackType
from typing import Protocol, Self

from accountable.application.ports.repositories import (
    ActivityRepository,
    ContactRepository,
    DealRepository,
    OrganizationRepository,
    SettingsRepository,
    StageHistoryRepository,
)


class UnitOfWork(Protocol):
    """Changes are kept only when ``commit`` is called before leaving the block."""

    organizations: OrganizationRepository
    contacts: ContactRepository
    deals: DealRepository
    stage_history: StageHistoryRepository
    activities: ActivityRepository
    settings: SettingsRepository

    def __enter__(self) -> Self:
        """Start the transaction."""

    def __exit__(
        self,
        exception_type: type[BaseException] | None,
        exception: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        """End the transaction, discarding anything not committed."""

    def commit(self) -> None:
        """Keep the changes."""


UnitOfWorkFactory = Callable[[], UnitOfWork]
