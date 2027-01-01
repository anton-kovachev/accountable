"""Stored stage history."""

from accountable.domain.stage import StageChange
from accountable.infrastructure import tables
from accountable.infrastructure.repositories import SqlRepository


class SqlStageHistoryRepository(SqlRepository[StageChange]):
    """Stage history in SQLite."""

    table = tables.stage_history
    record_type = StageChange
