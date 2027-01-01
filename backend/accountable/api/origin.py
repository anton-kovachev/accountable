"""Refuse changes that do not come from the app's own pages.

Any web page open in the browser can send requests to a local server. Browsers put the
sending page's address in the ``Origin`` header of every request that changes data, so
checking it stops other websites from altering the records.
"""

from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response

from accountable.api.errors import error_response

SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})


def add_origin_check(app: FastAPI, allowed_origins: frozenset[str]) -> None:
    """Reject changes with a missing or foreign ``Origin`` header."""

    @app.middleware("http")
    async def check_origin(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        refused = request.headers.get("origin") not in allowed_origins
        if request.method not in SAFE_METHODS and refused:
            return error_response(403, "Changes are only accepted from Accountable itself.")
        return await call_next(request)
