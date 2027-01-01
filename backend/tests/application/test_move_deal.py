"""BE-14: moving a deal to another stage."""

import pytest

from accountable.application.ports.clock import Clock
from accountable.application.ports.unit_of_work import UnitOfWorkFactory
from accountable.application.use_cases.deals import update_deal
from accountable.application.use_cases.move_deal import move_deal
from accountable.domain.activity import ActivityKind
from accountable.domain.errors import InvalidError
from accountable.domain.stage import Stage
from tests.helpers import history_of, new_deal, stored_data, timeline_of


def test_be14_a_new_stage_takes_its_probability_and_is_written_down(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal

    moved = move_deal(unit_of_work, clock, deal.id, Stage.NEGOTIATION).deal

    assert (moved.stage, moved.probability) == (Stage.NEGOTIATION, 75)
    history = history_of(unit_of_work, deal.id)
    assert [(entry.from_stage, entry.to_stage) for entry in history] == [
        (None, Stage.PROPOSAL),
        (Stage.PROPOSAL, Stage.NEGOTIATION),
    ]
    [entry] = timeline_of(unit_of_work, deal.id)
    assert entry.kind is ActivityKind.STAGE_CHANGE
    assert entry.description == "Moved from Proposal to Negotiation"
    assert entry.salesperson_name == "Sam Carter"


def test_be14_a_probability_set_by_hand_lasts_until_the_stage_changes(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    update_deal(unit_of_work, clock, deal.id, {"probability": 65})

    reordered = move_deal(unit_of_work, clock, deal.id, Stage.PROPOSAL).deal
    moved = move_deal(unit_of_work, clock, deal.id, Stage.QUALIFIED).deal

    assert reordered.probability == 65
    assert moved.probability == 25


@pytest.mark.parametrize(
    ("before", "order"),
    [({}, ["Third", "First", "Second"]), ({"before": None}, ["First", "Second", "Third"])],
)
def test_be18_a_moved_card_goes_to_the_top_or_the_bottom(
    unit_of_work: UnitOfWorkFactory,
    clock: Clock,
    before: dict[str, None],
    order: list[str],
) -> None:
    second = new_deal(unit_of_work, clock, sale_name="Second", stage=Stage.NEGOTIATION).deal
    first = new_deal(unit_of_work, clock, sale_name="First", stage=Stage.NEGOTIATION).deal
    third = new_deal(unit_of_work, clock, sale_name="Third").deal
    move_deal(unit_of_work, clock, second.id, Stage.NEGOTIATION, before=None)
    move_deal(unit_of_work, clock, first.id, Stage.NEGOTIATION, before=second.id)

    move_deal(unit_of_work, clock, third.id, Stage.NEGOTIATION, **before)

    assert _in_card_order(unit_of_work, {first.id, second.id, third.id}) == order


def test_be18_a_reorder_moves_the_card_and_writes_nothing_down(
    unit_of_work: UnitOfWorkFactory, clock: Clock
) -> None:
    bottom = new_deal(unit_of_work, clock, sale_name="Bottom").deal
    top = new_deal(unit_of_work, clock, sale_name="Top").deal
    update_deal(unit_of_work, clock, bottom.id, {"probability": 65})

    moved = move_deal(unit_of_work, clock, bottom.id, Stage.PROPOSAL, before=top.id).deal

    assert moved.probability == 65
    assert _in_card_order(unit_of_work, {bottom.id, top.id}) == ["Bottom", "Top"]
    assert len(history_of(unit_of_work, bottom.id)) == 1
    assert timeline_of(unit_of_work, bottom.id) == []


@pytest.mark.parametrize("stage", [Stage.PROPOSAL, Stage.NEW])
def test_be18_a_move_above_a_card_in_another_column_changes_nothing(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    elsewhere = new_deal(unit_of_work, clock, stage=Stage.QUALIFIED).deal
    before = stored_data(unit_of_work)

    with pytest.raises(InvalidError) as error:
        move_deal(unit_of_work, clock, deal.id, stage, before=elsewhere.id)

    assert set(error.value.fields) == {"before_deal_id"}
    assert stored_data(unit_of_work) == before


def _in_card_order(unit_of_work: UnitOfWorkFactory, ids: set[int]) -> list[str]:
    """The names of these deals, in the order their cards are in."""
    with unit_of_work() as work:
        deals = [deal for deal in work.deals.list_all() if deal.id in ids]
    return [deal.sale_name for deal in sorted(deals, key=lambda deal: deal.pipeline_position)]


@pytest.mark.parametrize(
    ("stage", "field"),
    [(Stage.WON, "actual_value_cents"), (Stage.NEW, "actual_value_cents")],
)
def test_be14_values_that_do_not_fit_the_stage_are_refused_and_nothing_changes(
    unit_of_work: UnitOfWorkFactory, clock: Clock, stage: Stage, field: str
) -> None:
    deal = new_deal(unit_of_work, clock).deal
    before = stored_data(unit_of_work)
    value = None if stage is Stage.WON else 5

    with pytest.raises(InvalidError) as error:
        move_deal(unit_of_work, clock, deal.id, stage, actual_value_cents=value)

    assert set(error.value.fields) == {field}
    assert stored_data(unit_of_work) == before
