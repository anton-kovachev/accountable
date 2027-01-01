"""Errors raised by business rules and use cases."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass


@dataclass(frozen=True)
class Blocker:
    """A record that stands in the way of an operation."""

    id: int
    name: str


class DomainError(Exception):
    """Base class for every expected failure."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class InvalidError(DomainError):
    """One or more values are missing or not allowed."""

    def __init__(self, fields: Mapping[str, str]) -> None:
        super().__init__("Check the highlighted fields.")
        self.fields = dict(fields)


class NotFoundError(DomainError):
    """The record does not exist."""


class ConflictError(DomainError):
    """The operation is not allowed in the record's current state."""

    def __init__(self, message: str, blockers: Sequence[Blocker] = ()) -> None:
        super().__init__(message)
        self.blockers = tuple(blockers)
