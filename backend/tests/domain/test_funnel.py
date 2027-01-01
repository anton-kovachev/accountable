"""BE-24: the sales funnel, worked out from stage history."""

from datetime import UTC, date, datetime

from accountable.domain.deal import Deal
from accountable.domain.funnel import FunnelStep, funnel
from accountable.domain.stage import Stage, StageChange

CREATED = datetime(2026, 1, 1, tzinfo=UTC)
NEW, QUALIFIED, PROPOSAL, NEGOTIATION, WON, LOST = list(Stage)


def journey(
    deal_id: int, *stages: Stage, value: int = 100, cancelled: bool = False
) -> tuple[Deal, list[StageChange]]:
    """A deal that has been through the given stages and is now at the last."""
    deal = Deal(
        id=deal_id,
        sale_name=f"Deal {deal_id}",
        organization_id=1,
        main_contact_id=1,
        stage=stages[-1],
        forecast_value_cents=value,
        probability=50,
        expected_close_date=date(2026, 6, 30),
        cancelled_at=CREATED if cancelled else None,
        created_at=CREATED,
        updated_at=CREATED,
    )
    history = [
        StageChange(deal_id=deal_id, from_stage=before, to_stage=after, changed_at=CREATED)
        for before, after in zip((None, *stages[:-1]), stages, strict=True)
    ]
    return deal, history


def steps(*journeys: tuple[Deal, list[StageChange]]) -> list[FunnelStep]:
    return funnel(
        [deal for deal, _ in journeys], [entry for _, history in journeys for entry in history]
    )


def counts(*journeys: tuple[Deal, list[StageChange]]) -> list[int]:
    return [step.count for step in steps(*journeys)]


def test_be24_there_is_a_step_for_each_stage_from_new_to_won() -> None:
    empty = steps()

    assert [step.stage for step in empty] == [NEW, QUALIFIED, PROPOSAL, NEGOTIATION, WON]
    assert [(step.count, step.forecast_value_cents) for step in empty] == [(0, 0)] * 5
    assert [step.from_previous for step in empty] == [None] * 5


def test_be24_skipped_stages_still_count() -> None:
    assert counts(journey(1, NEW, NEGOTIATION)) == [1, 1, 1, 1, 0]


def test_be24_a_deal_moved_back_or_reopened_keeps_its_furthest_stage() -> None:
    assert counts(journey(1, NEW, PROPOSAL, QUALIFIED)) == [1, 1, 1, 0, 0]
    assert counts(journey(1, NEW, NEGOTIATION, LOST, QUALIFIED)) == [1, 1, 1, 1, 0]
    # A sale that was Won and then reopened is no longer counted as Won.
    assert counts(journey(1, NEW, QUALIFIED, WON, NEW)) == [1, 1, 0, 0, 0]


def test_be24_lost_deals_count_as_far_as_they_got() -> None:
    assert counts(journey(1, NEW, QUALIFIED, LOST)) == [1, 1, 0, 0, 0]
    # Created as Lost, with no open stage in its history.
    assert counts(journey(2, LOST)) == [1, 0, 0, 0, 0]


def test_be24_a_won_deal_counts_in_every_step() -> None:
    assert counts(journey(1, WON)) == [1, 1, 1, 1, 1]
    assert counts(journey(2, NEW, WON)) == [1, 1, 1, 1, 1]


def test_be24_cancelled_deals_are_left_out_and_values_add_up() -> None:
    found = steps(
        journey(1, QUALIFIED, value=300),
        journey(2, WON, value=1_000),
        journey(3, WON, value=50_000, cancelled=True),
    )

    assert [step.forecast_value_cents for step in found] == [1_300, 1_300, 1_000, 1_000, 1_000]


def test_be24_from_previous_is_a_whole_percentage_rounded_half_up() -> None:
    # 8 deals reach New, 3 of them Qualified (37.5%), 1 of those Proposal (33.3%).
    journeys = [journey(number, NEW) for number in range(1, 6)]
    journeys += [journey(6, QUALIFIED), journey(7, QUALIFIED), journey(8, PROPOSAL)]

    found = steps(*journeys)

    # Proposal is empty, so Won has nothing to be a percentage of.
    assert [step.from_previous for step in found] == [None, 38, 33, 0, None]
