"""Stored contacts."""

from typing import Any

from accountable.domain.contact import Contact, email_key
from accountable.infrastructure import tables
from accountable.infrastructure.repositories import SqlRepository


class SqlContactRepository(SqlRepository[Contact]):
    """Contacts in SQLite."""

    table = tables.contacts
    record_type = Contact

    def _values(self, record: Contact) -> dict[str, Any]:
        return {**super()._values(record), "email_key": email_key(record.email)}
