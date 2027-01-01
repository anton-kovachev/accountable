"""The one row of settings."""

from dataclasses import asdict

from sqlalchemy import Connection, delete, insert, select

from accountable.domain.settings import Settings
from accountable.infrastructure import tables


class SqlSettingsRepository:
    """Settings in SQLite."""

    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def get(self) -> Settings | None:
        """The settings, or nothing in a new database."""
        row = self._connection.execute(select(tables.settings)).one_or_none()
        if row is None:
            return None
        return Settings(
            salesperson_name=row.salesperson_name,
            closed_deal_retention_days=row.closed_deal_retention_days,
            deal_reopening_days=row.deal_reopening_days,
        )

    def save(self, settings: Settings) -> None:
        """Store the settings, replacing any there are."""
        self.delete_all()
        self._connection.execute(insert(tables.settings).values(id=1, **asdict(settings)))

    def delete_all(self) -> None:
        """Remove the settings; used only to reset the data."""
        self._connection.execute(delete(tables.settings))
