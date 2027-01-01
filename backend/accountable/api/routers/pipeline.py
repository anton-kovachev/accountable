"""``/api/pipeline``: the board."""

from fastapi import APIRouter

from accountable.api.dependencies import ServicesDep
from accountable.api.schemas.pipeline import PipelineResponse
from accountable.application.use_cases import pipeline

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])


@router.get("")
def get_pipeline(services: ServicesDep) -> PipelineResponse:
    """Cards in order, column totals, and totals for the open deals."""
    return PipelineResponse.of(pipeline.get_pipeline(services.unit_of_work, services.clock))
