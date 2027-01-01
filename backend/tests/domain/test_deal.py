"""BE-12: what makes a deal valid."""

from dataclasses import replace
from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest

from accountable.domain.contact import Contact, ContactStatus
from accountable.domain.deal import Deal
from accountable.domain.errors import InvalidError
from accountable.domain.stage import Stage

TODAY = date(2026, 6, 17)
MOMENT = datetime(2026, 1, 1, tzinfo=UTC)

DEAL = Deal(
    sale_name="Cold store",
    organization_id=1,
    main_contact_id=1,
    stage=Stage.PROPOSAL,
    forecast_value_cents=100_000,
    probability=50,
    expected_close_date=TODAY,
    created_at=MOMENT,
    updated_at=MOMENT,
)

WON: dict[str, Any] = {"stage": Stage.WON, "actual_close_date": TODAY, "actual_value_cents": 0}


def refused_fields(**values: Any) -> set[str]:
    with pytest.raises(InvalidError) as error:
        replace(DEAL, **values).check(TODAY)
    return set(error.value.fields)


@pytest.mark.parametrize("probability", [0, 100])
def test_be12_probability_runs_from_0_to_100(probability: int) -> None:
    replace(DEAL, probability=probability).check(TODAY)


@pytest.mark.parametrize("probability", [-1, 101])
def test_be12_probability_outside_the_range_is_refused(probability: int) -> None:
    assert refused_fields(probability=probability) == {"probability"}


def test_be12_name_and_forecast_value_are_required() -> None:
    assert refused_fields(sale_name=" ", forecast_value_cents=-1) == {
        "sale_name",
        "forecast_value_cents",
    }


def test_be12_won_needs_a_close_date_and_an_actual_value() -> None:
    replace(DEAL, **WON).check(TODAY)

    assert refused_fields(**{**WON, "actual_value_cents": None}) == {"actual_value_cents"}
    assert refused_fields(**{**WON, "actual_close_date": None}) == {"actual_close_date"}


def test_be12_the_close_date_cannot_be_in_the_future() -> None:
    tomorrow = TODAY + timedelta(days=1)

    assert refused_fields(**{**WON, "actual_close_date": tomorrow}) == {"actual_close_date"}


def test_be12_only_closed_deals_have_actual_values() -> None:
    assert refused_fields(actual_close_date=TODAY, actual_value_cents=1) == {
        "actual_close_date",
        "actual_value_cents",
    }
    assert refused_fields(stage=Stage.LOST, actual_close_date=TODAY, actual_value_cents=1) == {
        "actual_value_cents"
    }


def test_be12_the_main_contact_belongs_to_the_organization() -> None:
    contact = Contact(
        first_name="Zelda",
        last_name="Quorn",
        email="zelda@northwind.example",
        organization_id=2,
        status=ContactStatus.LEAD,
        created_at=MOMENT,
        updated_at=MOMENT,
    )

    with pytest.raises(InvalidError) as error:
        DEAL.check_main_contact(contact)

    assert set(error.value.fields) == {"main_contact_id"}
