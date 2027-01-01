"""Reopen a closed deal."""

from dataclasses import replace
from datetime import date

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.read_models import DealView
from accountable.application.use_cases.common import require
from accountable.application.use_cases.deal_common import (
    add_timeline_entry,
    current_settings,
    load_editable,
    place_card,
    record_stage,
    view,
)
from accountable.domain.activity import ActivityKind
from accountable.domain.deal_dates import can_reopen
from accountable.domain.errors import ConflictError, InvalidError
from accountable.domain.positioning import TOP, BeforeDeal
from accountable.domain.retirement import is_out_of_use
from accountable.domain.stage import DEFAULT_PROBABILITIES, Stage, reopened_description


def reopen_deal(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    deal_id: int,
    stage: Stage,
    expected_close_date: date,
    *,
    before: BeforeDeal = TOP,
) -> DealView:
    """Put a closed deal back into an open stage.

    The actual close date and value are cleared and the stage's default probability applies.

    Raises:
        NotFoundError: When there is no such deal.
        ConflictError: When the deal is cancelled or already open, the period has passed,
            or its organization or main contact is retired.
        InvalidError: When the stage is closed or the date is in the past.
    """
    with unit_of_work() as work:
        deal = load_editable(work, deal_id)
        today = clock.today()
        if deal.stage.is_open:
            raise ConflictError("This deal is already open.")
        if not can_reopen(deal, today, current_settings(work).deal_reopening_days):
            raise ConflictError("The reopening period for this deal has passed.")
        errors: dict[str, str] = {}
        if not stage.is_open:
            errors["stage"] = "Choose an open stage."
        if expected_close_date < today:
            errors["expected_close_date"] = "Choose today or a later date."
        if errors:
            raise InvalidError(errors)
        organization = require(work.organizations, deal.organization_id, "organization")
        if is_out_of_use(organization):
            raise ConflictError(f"{organization.name} is retired. Restore it before reopening.")
        contact = require(work.contacts, deal.main_contact_id, "contact")
        if is_out_of_use(contact):
            raise ConflictError(
                f"{contact.full_name} is retired. Edit the deal to choose another main contact "
                "before reopening it."
            )
        reopened = replace(
            deal,
            stage=stage,
            probability=DEFAULT_PROBABILITIES[stage],
            expected_close_date=expected_close_date,
            actual_close_date=None,
            actual_value_cents=None,
            updated_at=clock.now(),
        )
        reopened.check(today)
        reopened = place_card(work, reopened, before)
        record_stage(work, clock, reopened, deal.stage)
        add_timeline_entry(
            work, clock, deal.id, ActivityKind.REOPENED, reopened_description(deal.stage, stage)
        )
        result = view(work, clock, reopened)
        work.commit()
    return result
