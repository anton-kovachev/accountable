"""The dashboard response."""

from dataclasses import asdict
from datetime import date

from accountable.api.schemas.activities import ActivityResponse
from accountable.api.schemas.common import ResponseModel
from accountable.application.read_models import ActivityView, Dashboard
from accountable.domain.stage import Stage


class HeadlineResponse(ResponseModel):
    """The open pipeline, and what was won this month."""

    open_value_cents: int
    expected_revenue_cents: int
    won_revenue_cents: int
    won_count: int


class FunnelStepResponse(ResponseModel):
    """The deals that reached a stage."""

    stage: Stage
    count: int
    forecast_value_cents: int
    from_previous: int | None


class LostResponse(ResponseModel):
    """The deals that are Lost now."""

    count: int
    forecast_value_cents: int


class MonthResponse(ResponseModel):
    """What was won in one month, named by its first day."""

    month: date
    won_revenue_cents: int
    won_count: int


class FollowUpsResponse(ResponseModel):
    """The follow-ups not yet done, soonest first in each group."""

    overdue: list[ActivityResponse]
    today: list[ActivityResponse]
    upcoming: list[ActivityResponse]


def _entries(items: list[ActivityView]) -> list[ActivityResponse]:
    return [ActivityResponse.of(item) for item in items]


class DashboardResponse(ResponseModel):
    """Everything on the landing page."""

    headline: HeadlineResponse
    funnel: list[FunnelStepResponse]
    lost: LostResponse
    months: list[MonthResponse]
    follow_ups: FollowUpsResponse
    recent_activity: list[ActivityResponse]

    @classmethod
    def of(cls, item: Dashboard) -> "DashboardResponse":
        """Build the response."""
        return cls(
            headline=HeadlineResponse(**asdict(item.headline)),
            funnel=[FunnelStepResponse(**asdict(step)) for step in item.funnel],
            lost=LostResponse(**asdict(item.lost)),
            months=[MonthResponse(**asdict(month)) for month in item.months],
            follow_ups=FollowUpsResponse(
                overdue=_entries(item.follow_ups.overdue),
                today=_entries(item.follow_ups.today),
                upcoming=_entries(item.follow_ups.upcoming),
            ),
            recent_activity=_entries(item.recent_activity),
        )
