"""Turn domain errors and invalid requests into 400, 404, and 409 responses."""

from collections.abc import Mapping, Sequence
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from accountable.api.schemas.common import BlockerResponse, ErrorResponse
from accountable.domain.errors import ConflictError, InvalidError, NotFoundError


def error_response(
    status: int,
    detail: str,
    fields: Mapping[str, str] | None = None,
    blockers: Sequence[BlockerResponse] = (),
) -> JSONResponse:
    """Build an error response in the shared shape."""
    body = ErrorResponse(detail=detail, fields=dict(fields or {}), blockers=list(blockers))
    return JSONResponse(body.model_dump(), status_code=status)


def _field_errors(errors: Sequence[Any]) -> dict[str, str]:
    fields: dict[str, str] = {}
    for error in errors:
        location = [str(part) for part in error["loc"] if part not in ("body", "query", "path")]
        name = location[0] if location else "request"
        message = "This is required." if error["type"] == "missing" else "Enter a valid value."
        fields.setdefault(name, message)
    return fields


def register_error_handlers(app: FastAPI) -> None:
    """Attach the handlers to the application."""

    @app.exception_handler(InvalidError)
    def invalid(_: Request, error: InvalidError) -> JSONResponse:
        return error_response(400, error.message, error.fields)

    @app.exception_handler(RequestValidationError)
    def malformed(_: Request, error: RequestValidationError) -> JSONResponse:
        return error_response(400, "Check the highlighted fields.", _field_errors(error.errors()))

    @app.exception_handler(NotFoundError)
    def not_found(_: Request, error: NotFoundError) -> JSONResponse:
        return error_response(404, error.message)

    @app.exception_handler(ConflictError)
    def conflict(_: Request, error: ConflictError) -> JSONResponse:
        blockers = [BlockerResponse(id=item.id, name=item.name) for item in error.blockers]
        return error_response(409, error.message, blockers=blockers)
