"""The pipeline board response."""

from accountable.api.schemas.common import ResponseModel
from accountable.api.schemas.deals import DealResponse
from accountable.application.read_models import Pipeline, PipelineColumn
from accountable.domain.stage import Stage


class TotalsResponse(ResponseModel):
    """How many deals, and what they are worth."""

    count: int
    forecast_value_cents: int
    expected_revenue_cents: int


class PipelineColumnResponse(ResponseModel):
    """One stage of the board."""

    stage: Stage
    totals: TotalsResponse
    actual_value_cents: int | None
    cards: list[DealResponse]

    @classmethod
    def of(cls, column: PipelineColumn) -> "PipelineColumnResponse":
        """Build the response."""
        return cls(
            stage=column.stage,
            totals=TotalsResponse.model_validate(column.totals),
            actual_value_cents=column.actual_value_cents,
            cards=[DealResponse.of(card) for card in column.cards],
        )


class PipelineResponse(ResponseModel):
    """The whole board."""

    columns: list[PipelineColumnResponse]
    open_totals: TotalsResponse

    @classmethod
    def of(cls, pipeline: Pipeline) -> "PipelineResponse":
        """Build the response."""
        return cls(
            columns=[PipelineColumnResponse.of(column) for column in pipeline.columns],
            open_totals=TotalsResponse.model_validate(pipeline.open_totals),
        )
