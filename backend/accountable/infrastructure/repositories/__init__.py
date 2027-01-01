"""Repositories on SQLite. Each record's fields match the columns of its table."""

from dataclasses import fields
from typing import Any

from sqlalchemy import Connection, Row, Table, delete, insert, select, update

from accountable.domain.record import Record


class SqlRepository[T: Record]:
    """Store records of one kind in one table."""

    table: Table
    record_type: type[T]

    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def get(self, record_id: int) -> T | None:
        """The record with this id, if there is one."""
        query = select(self.table).where(self.table.c.id == record_id)
        row = self._connection.execute(query).one_or_none()
        return None if row is None else self._to_record(row)

    def list_all(self) -> list[T]:
        """Every record, in the order they were added."""
        query = select(self.table).order_by(self.table.c.id)
        return [self._to_record(row) for row in self._connection.execute(query)]

    def add(self, record: T) -> T:
        """Save a new record and return it with its id."""
        result = self._connection.execute(insert(self.table).values(self._values(record)))
        key = result.inserted_primary_key
        if key is None:
            raise RuntimeError(f"SQLite returned no id for a new row in {self.table.name}")
        stored = self.get(key[0])
        if stored is None:
            raise RuntimeError(f"The new row in {self.table.name} cannot be read back")
        return stored

    def update(self, record: T) -> None:
        """Save changes to an existing record."""
        statement = update(self.table).where(self.table.c.id == record.id)
        self._connection.execute(statement.values(self._values(record)))

    def delete_all(self) -> None:
        """Remove every record; used only to reset the data."""
        self._connection.execute(delete(self.table))

    def _values(self, record: T) -> dict[str, Any]:
        return {
            field.name: getattr(record, field.name)
            for field in fields(record)
            if field.name != "id"
        }

    def _to_record(self, row: Row[Any]) -> T:
        values = row._mapping
        return self.record_type(**{f.name: values[f.name] for f in fields(self.record_type)})
