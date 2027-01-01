"""Give routes what their use cases need."""

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Request

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory


@dataclass(frozen=True)
class Services:
    """The ports the application was wired with."""

    unit_of_work: UnitOfWorkFactory
    clock: Clock


def _services(request: Request) -> Services:
    services: Services = request.app.state.services
    return services


ServicesDep = Annotated[Services, Depends(_services)]
