"""Stored activities."""

from accountable.domain.activity import Activity
from accountable.infrastructure import tables
from accountable.infrastructure.repositories import SqlRepository


class SqlActivityRepository(SqlRepository[Activity]):
    """Activities in SQLite."""

    table = tables.activities
    record_type = Activity
