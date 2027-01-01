"""The SQLite tables. There is no migration tool: ``npm run seed`` rebuilds them."""

from datetime import UTC, datetime
from enum import Enum as PythonEnum
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    ColumnClause,
    Date,
    DateTime,
    Dialect,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    TypeDecorator,
    and_,
    column,
    or_,
)

from accountable.domain.activity import ActivityKind, ActivityType
from accountable.domain.contact import ContactStatus
from accountable.domain.stage import Stage


class UtcDateTime(TypeDecorator[datetime]):
    """A moment stored in UTC. SQLite keeps no time zone, so it is restored on reading."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError(f"A moment without a time zone cannot be stored: {value}")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        return None if value is None else value.replace(tzinfo=UTC)


def _enum(values: type[PythonEnum], name: str) -> Enum:
    return Enum(
        values,
        name=name,
        values_callable=lambda enum: [member.value for member in enum],
        native_enum=False,
        create_constraint=True,
        length=20,
    )


def _timestamps() -> tuple[Column[Any], Column[Any]]:
    return (
        Column("created_at", UtcDateTime, nullable=False),
        Column("updated_at", UtcDateTime, nullable=False),
    )


metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("address", String),
    Column("business_type", String),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    Column("average_revenue_5y_cents", Integer),
    Column("average_employee_count_5y", Integer),
    *_timestamps(),
    Column("retired_at", UtcDateTime),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("first_name", String, nullable=False),
    Column("last_name", String, nullable=False),
    Column("email", String, nullable=False),
    # The email without capitals, so that no two contacts can share an address.
    Column("email_key", String, nullable=False, unique=True),
    Column("phone", String),
    Column("occupation", String),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False),
    Column("status", _enum(ContactStatus, "contact_status"), nullable=False),
    *_timestamps(),
    Column("retired_at", UtcDateTime),
)

_closed = column("stage").in_([Stage.WON.value, Stage.LOST.value])
_won = column("stage") == Stage.WON.value

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("sale_name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False),
    Column("main_contact_id", ForeignKey("contacts.id"), nullable=False),
    Column("stage", _enum(Stage, "deal_stage"), nullable=False),
    Column("forecast_value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", Date, nullable=False),
    Column("actual_close_date", Date),
    Column("actual_value_cents", Integer),
    Column("pipeline_position", Integer, nullable=False),
    *_timestamps(),
    Column("cancelled_at", UtcDateTime),
    CheckConstraint(column("forecast_value_cents") >= 0, name="forecast_value_not_negative"),
    CheckConstraint(column("probability").between(0, 100), name="probability_range"),
    CheckConstraint(
        or_(
            and_(_closed, column("actual_close_date").is_not(None)),
            and_(~_closed, column("actual_close_date").is_(None)),
        ),
        name="close_date_when_closed",
    ),
    CheckConstraint(
        or_(
            and_(_won, column("actual_value_cents").is_not(None)),
            and_(~_won, column("actual_value_cents").is_(None)),
        ),
        name="actual_value_when_won",
    ),
)

stage_history = Table(
    "stage_history",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", ForeignKey("deals.id"), nullable=False, index=True),
    Column("from_stage", _enum(Stage, "history_from_stage")),
    Column("to_stage", _enum(Stage, "history_to_stage"), nullable=False),
    Column("changed_at", UtcDateTime, nullable=False),
)

_organization: ColumnClause[int] = column("organization_id")
_contact: ColumnClause[int] = column("contact_id")
_deal: ColumnClause[int] = column("deal_id")

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("kind", _enum(ActivityKind, "activity_kind"), nullable=False),
    Column("type", _enum(ActivityType, "activity_type")),
    Column("salesperson_name", String, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), index=True),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("deal_id", ForeignKey("deals.id"), index=True),
    Column("description", String, nullable=False),
    Column("occurred_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False),
    *_timestamps(),
    CheckConstraint(
        or_(
            and_(_organization.is_not(None), _contact.is_(None), _deal.is_(None)),
            and_(_organization.is_(None), _contact.is_not(None), _deal.is_(None)),
            and_(_organization.is_(None), _contact.is_(None), _deal.is_not(None)),
        ),
        name="one_linked_record",
    ),
)

settings = Table(
    "settings",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("salesperson_name", String, nullable=False),
    Column("closed_deal_retention_days", Integer, nullable=False),
    Column("deal_reopening_days", Integer, nullable=False),
    CheckConstraint(column("id") == 1, name="one_row"),
    CheckConstraint(column("closed_deal_retention_days") > 0, name="retention_positive"),
    CheckConstraint(column("deal_reopening_days") > 0, name="reopening_positive"),
)
