"""Shapes shared by several routes."""

from datetime import date, datetime
from typing import Annotated

from fastapi import Path
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field

from accountable.domain.stage import Stage

# Far beyond any real sale, and well within what SQLite can store.
LARGEST_NUMBER = 10**15

WholeNumber = Annotated[int, Field(ge=-LARGEST_NUMBER, le=LARGEST_NUMBER)]
RecordId = Annotated[int, Path(ge=1, le=LARGEST_NUMBER)]


def _blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


# Optional text: surrounding spaces are dropped and an empty box means no value.
OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]


class RequestModel(BaseModel):
    """A request body. Spaces around text are dropped and unknown values refused."""

    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class ResponseModel(BaseModel):
    """A response body, filled from a record."""

    model_config = ConfigDict(from_attributes=True)


class BlockerResponse(BaseModel):
    """A record that stands in the way of an operation."""

    id: int
    name: str


class ErrorResponse(BaseModel):
    """The body of every error response."""

    detail: str
    fields: dict[str, str] = {}
    blockers: list[BlockerResponse] = []


class DealSummaryResponse(ResponseModel):
    """A deal as listed on the records linked to it."""

    id: int
    sale_name: str
    organization_id: int
    main_contact_id: int
    stage: Stage
    forecast_value_cents: int
    probability: int
    expected_close_date: date
    actual_close_date: date | None
    actual_value_cents: int | None
    cancelled_at: datetime | None
