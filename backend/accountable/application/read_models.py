"""What the use cases hand back when more than one record is involved."""

from dataclasses import dataclass
from enum import StrEnum

from accountable.domain.activity import Activity
from accountable.domain.contact import Contact
from accountable.domain.deal import Deal
from accountable.domain.funnel import FunnelStep
from accountable.domain.metrics import HeadlineFigures, LostFigures, MonthFigures
from accountable.domain.organization import Organization
from accountable.domain.stage import Stage, StageChange


@dataclass(frozen=True)
class DealView:
    """A deal with its names, and what today's date and the settings say about it."""

    deal: Deal
    organization_name: str
    main_contact_name: str
    main_contact_retired: bool
    is_late: bool
    can_reopen: bool


class RecordType(StrEnum):
    """The kinds of record an activity can be linked to."""

    ORGANIZATION = "organization"
    CONTACT = "contact"
    DEAL = "deal"


@dataclass(frozen=True)
class ActivityView:
    """An activity, the record it is linked to, and whether it can be edited now."""

    activity: Activity
    record_type: RecordType
    record_id: int
    record_name: str
    editable: bool


@dataclass(frozen=True)
class FollowUps:
    """The follow-ups not yet done, soonest first in each group."""

    overdue: list[ActivityView]
    today: list[ActivityView]
    upcoming: list[ActivityView]


@dataclass(frozen=True)
class Dashboard:
    """Everything on the landing page."""

    headline: HeadlineFigures
    funnel: list[FunnelStep]
    lost: LostFigures
    months: list[MonthFigures]
    follow_ups: FollowUps
    recent_activity: list[ActivityView]


@dataclass(frozen=True)
class Totals:
    """How many deals, and what they are worth."""

    count: int
    forecast_value_cents: int
    expected_revenue_cents: int


@dataclass(frozen=True)
class PipelineColumn:
    """One stage of the board. Only the Won column has an actual value."""

    stage: Stage
    totals: Totals
    actual_value_cents: int | None
    cards: list[DealView]


@dataclass(frozen=True)
class Pipeline:
    """The whole board, with totals for the open deals."""

    columns: list[PipelineColumn]
    open_totals: Totals


@dataclass(frozen=True)
class DealDetail:
    """A deal and its stage history, oldest first."""

    view: DealView
    stage_history: list[StageChange]


@dataclass(frozen=True)
class ContactWithOrganization:
    """A contact and the name of where they work."""

    contact: Contact
    organization_name: str


@dataclass(frozen=True)
class OrganizationDetail:
    """An organization and its linked records."""

    organization: Organization
    contacts: list[ContactWithOrganization]
    deals: list[Deal]


@dataclass(frozen=True)
class ContactDetail:
    """A contact and the deals they are the main contact of."""

    contact: ContactWithOrganization
    deals: list[Deal]
