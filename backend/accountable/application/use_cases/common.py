"""Small steps that several use cases share."""

from accountable.application.ports.repositories import Repository
from accountable.domain.errors import NotFoundError
from accountable.domain.record import Record


def require[T: Record](repository: Repository[T], record_id: int, kind: str) -> T:
    """The record with this id.

    Raises:
        NotFoundError: When there is none.
    """
    record = repository.get(record_id)
    if record is None:
        raise NotFoundError(f"There is no {kind} with id {record_id}.")
    return record


def matches(search: str, *values: str | None) -> bool:
    """Whether any value contains the searched text, ignoring capital letters."""
    wanted = search.strip().casefold()
    return any(wanted in (value or "").casefold() for value in values)
