"""``/api/dashboard``: the landing page in one request."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.dashboard import DashboardResponse
from accountable.application.use_cases.dashboard import get_dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def read_dashboard(services: ServicesDep) -> DashboardResponse:
    """The figures, funnel, follow-ups, charts, and recent activity."""
    return DashboardResponse.of(get_dashboard(services.unit_of_work, services.clock))
