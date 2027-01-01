"""Composition root: connect the layers and create the application."""

from fastapi import FastAPI

from accountable.api.app import create_app
from accountable.api.dependencies import Services
from accountable.application.ports.clock import Clock
from accountable.application.use_cases.seed_data import seed_if_empty
from accountable.infrastructure.clock import SystemClock
from accountable.infrastructure.config import Config, load_config
from accountable.infrastructure.database import create_schema, open_database
from accountable.infrastructure.unit_of_work import unit_of_work_factory


def build_app(config: Config, clock: Clock | None = None) -> FastAPI:
    """Wire the application together for a configuration.

    Args:
        config: Where the data is and who may change it.
        clock: Tells the time; the computer's clock when left out.

    Returns:
        The application. A new database is created and seeded when it starts.
    """
    used_clock = clock or SystemClock()
    engine = open_database(config.database_path)
    unit_of_work = unit_of_work_factory(engine)

    def start() -> None:
        create_schema(engine)
        seed_if_empty(unit_of_work, used_clock)

    return create_app(
        services=Services(unit_of_work=unit_of_work, clock=used_clock),
        allowed_origins=config.allowed_origins,
        on_startup=start,
        on_shutdown=engine.dispose,
    )


app = build_app(load_config())
