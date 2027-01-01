"""Stored organizations."""

from accountable.domain.organization import Organization
from accountable.infrastructure import tables
from accountable.infrastructure.repositories import SqlRepository


class SqlOrganizationRepository(SqlRepository[Organization]):
    """Organizations in SQLite."""

    table = tables.organizations
    record_type = Organization
