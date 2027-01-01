"""Stored deals."""

from accountable.domain.deal import Deal
from accountable.infrastructure import tables
from accountable.infrastructure.repositories import SqlRepository


class SqlDealRepository(SqlRepository[Deal]):
    """Deals in SQLite."""

    table = tables.deals
    record_type = Deal
