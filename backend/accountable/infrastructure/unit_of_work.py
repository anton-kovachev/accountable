"""A unit of work as one SQLite transaction."""

from threading import Lock
from types import TracebackType
from typing import Self

from sqlalchemy import Engine

from accountable.application.ports.repositories import (
    ActivityRepository,
    ContactRepository,
    DealRepository,
    OrganizationRepository,
    SettingsRepository,
    StageHistoryRepository,
)
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.infrastructure.repositories.activities import SqlActivityRepository
from accountable.infrastructure.repositories.contacts import SqlContactRepository
from accountable.infrastructure.repositories.deals import SqlDealRepository
from accountable.infrastructure.repositories.organizations import SqlOrganizationRepository
from accountable.infrastructure.repositories.settings import SqlSettingsRepository
from accountable.infrastructure.repositories.stage_history import SqlStageHistoryRepository


class SqliteUnitOfWork:
    """Units of work run one at a time, so that reading and then writing is safe."""

    organizations: OrganizationRepository
    contacts: ContactRepository
    deals: DealRepository
    stage_history: StageHistoryRepository
    activities: ActivityRepository
    settings: SettingsRepository

    def __init__(self, engine: Engine, lock: Lock) -> None:
        self._engine = engine
        self._lock = lock

    def __enter__(self) -> Self:
        self._lock.acquire()
        try:
            self._connection = self._engine.connect()
        except BaseException:
            self._lock.release()
            raise
        self.organizations = SqlOrganizationRepository(self._connection)
        self.contacts = SqlContactRepository(self._connection)
        self.deals = SqlDealRepository(self._connection)
        self.stage_history = SqlStageHistoryRepository(self._connection)
        self.activities = SqlActivityRepository(self._connection)
        self.settings = SqlSettingsRepository(self._connection)
        return self

    def __exit__(
        self,
        exception_type: type[BaseException] | None,
        exception: BaseException | None,
        traceback: TracebackType | None,
    ) -> None:
        try:
            # Closing discards anything that was not committed.
            self._connection.close()
        finally:
            self._lock.release()

    def commit(self) -> None:
        """Keep the changes."""
        self._connection.commit()


def unit_of_work_factory(engine: Engine) -> UnitOfWorkFactory:
    """Make units of work that share one lock."""
    lock = Lock()
    return lambda: SqliteUnitOfWork(engine, lock)
