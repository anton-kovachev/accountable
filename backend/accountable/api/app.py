"""Build the FastAPI application from the parts it is given."""

from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI

from accountable.api.dependencies import Services
from accountable.api.errors import register_error_handlers
from accountable.api.origin import add_origin_check
from accountable.api.routers import (
    activities,
    contacts,
    dashboard,
    deals,
    organizations,
    pipeline,
    settings,
)


def create_app(
    *,
    services: Services,
    allowed_origins: frozenset[str],
    on_startup: Callable[[], object],
    on_shutdown: Callable[[], object],
) -> FastAPI:
    """Create the application.

    Args:
        services: What the use cases work with.
        allowed_origins: Web addresses whose pages may change data.
        on_startup: Run before the first request.
        on_shutdown: Run when the server stops.

    Returns:
        The application, ready to serve.
    """

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        on_startup()
        try:
            yield
        finally:
            on_shutdown()

    # The built-in documentation pages load their scripts from the internet.
    app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, lifespan=lifespan)
    app.state.services = services
    register_error_handlers(app)
    add_origin_check(app, allowed_origins)
    for module in (organizations, contacts, deals, pipeline, activities, dashboard, settings):
        app.include_router(module.router)
    return app
