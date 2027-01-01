"""The SQLite database file."""

from pathlib import Path
from typing import Any

from sqlalchemy import Engine, create_engine, event

from accountable.infrastructure.tables import metadata


def open_database(path: Path) -> Engine:
    """Prepare access to the database. The file is not touched until it is used."""
    # With autocommit off, every unit of work is one SQLite transaction.
    engine = create_engine(f"sqlite:///{path}", connect_args={"autocommit": False})

    @event.listens_for(engine, "connect")
    def enforce_foreign_keys(connection: Any, _: object) -> None:
        # SQLite ignores this setting inside a transaction.
        connection.autocommit = True
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
        connection.autocommit = False

    return engine


def create_schema(engine: Engine) -> None:
    """Create the folder, file, and any missing tables."""
    Path(str(engine.url.database)).parent.mkdir(parents=True, exist_ok=True)
    metadata.create_all(engine)


def recreate_schema(engine: Engine) -> None:
    """Drop every table and create them again, keeping the file (Windows may have it open)."""
    create_schema(engine)
    with engine.begin() as connection:
        metadata.drop_all(connection)
        metadata.create_all(connection)
