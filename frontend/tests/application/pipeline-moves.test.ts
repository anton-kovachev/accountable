import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/application/errors";
import { dropBefore, placeCard, planDrop, useBoardMoves } from "@/application/pipeline-moves";
import type { Deal } from "@/domain/deal";
import type { Pipeline } from "@/domain/pipeline";
import type { Stage } from "@/domain/stage";

import { appProviders, deal, fakeGateways, pipeline } from "../presentation/render";

const first = deal({ id: 1, saleName: "First" });
const second = deal({ id: 2, saleName: "Second" });
const third = deal({ id: 3, saleName: "Third" });
const column = [first, second, third];

const idsIn = (board: Pipeline, stage: Stage) =>
  board.columns.find((each) => each.stage === stage)?.cards.map((card) => card.id);

/** The request a drop makes, as `planDrop` sees it after working out the place. */
function drop(card: Deal, cards: Deal[], stage: Stage, overId: number | null, lower = false) {
  return planDrop(card, cards, stage, dropBefore(cards, card.id, overId, lower));
}

describe("FE-07: what dropping a card sends", () => {
  it("moves a card to another open stage, above or below the card it lands on", () => {
    const target = [deal({ id: 7, stage: "qualified" }), deal({ id: 8, stage: "qualified" })];

    expect(drop(first, target, "qualified", 7)).toEqual({
      kind: "move",
      move: { stage: "qualified", beforeDealId: 7 },
    });
    expect(drop(first, target, "qualified", 7, true)).toEqual({
      kind: "move",
      move: { stage: "qualified", beforeDealId: 8 },
    });
    expect(drop(first, target, "qualified", null)).toEqual({
      kind: "move",
      move: { stage: "qualified", beforeDealId: null },
    });
  });

  it("keeps the exact place when reordering within a column", () => {
    // Downwards a card goes below the one it is dropped on, upwards above it.
    expect(drop(first, column, "proposal", 2)).toEqual({
      kind: "move",
      move: { stage: "proposal", beforeDealId: 3 },
    });
    expect(drop(first, column, "proposal", 3)).toEqual({
      kind: "move",
      move: { stage: "proposal", beforeDealId: null },
    });
    expect(drop(third, column, "proposal", 1)).toEqual({
      kind: "move",
      move: { stage: "proposal", beforeDealId: 1 },
    });
  });

  it("sends nothing when a card is dropped where it was", () => {
    expect(drop(second, column, "proposal", 2)).toEqual({ kind: "none" });
    expect(drop(third, column, "proposal", null)).toEqual({ kind: "none" });
  });

  it("asks for more before closing or reopening", () => {
    const closed = deal({ id: 9, stage: "won", canReopen: true });

    expect(drop(first, [], "won", null)).toEqual({ kind: "won" });
    expect(drop(first, [], "lost", null)).toEqual({ kind: "lost" });
    expect(drop(closed, [], "new", null)).toEqual({ kind: "reopen", stage: "new" });
  });

  it("explains why a closed card goes back", () => {
    const expired = deal({ id: 9, saleName: "Old sale", stage: "lost", canReopen: false });

    expect(drop(expired, [], "new", null)).toEqual({
      kind: "refused",
      message: "Old sale can no longer be reopened.",
    });
    expect(drop(expired, [], "won", null)).toEqual({
      kind: "refused",
      message: "A closed deal cannot move to Won. Reopen it first.",
    });
  });

  it("shows a placed card without touching the rest of the board", () => {
    const board = pipeline(column);

    const moved = placeCard(board, { dealId: 3, stage: "new", beforeDealId: null });

    expect(idsIn(moved, "new")).toEqual([3]);
    expect(idsIn(moved, "proposal")).toEqual([1, 2]);
    expect(idsIn(board, "proposal")).toEqual([1, 2, 3]);
    expect(moved.openTotals).toBe(board.openTotals);
  });
});

describe("FE-07: a move on its way to the server", () => {
  it("shows the card moved, and puts it back when the move is refused", async () => {
    const gateways = fakeGateways();
    let refuse: (error: Error) => void = () => {};
    gateways.deals.move.mockReturnValue(
      new Promise<Deal>((_, reject) => {
        refuse = reject;
      }),
    );
    const { result } = renderHook(() => useBoardMoves(), { wrapper: appProviders(gateways) });
    await waitFor(() => expect(result.current.pipeline).toBeDefined());
    const shown = (stage: Stage) => idsIn(result.current.pipeline!, stage);

    let outcome: Promise<unknown> = Promise.resolve();
    act(() => {
      outcome = result.current
        .send(1, { stage: "qualified", beforeDealId: null })
        .catch((error: unknown) => error);
    });
    await waitFor(() => expect(shown("qualified")).toEqual([1]));
    expect(gateways.deals.move).toHaveBeenCalledWith(1, {
      stage: "qualified",
      beforeDealId: null,
    });

    await act(async () => {
      refuse(new ApiError("That move is not allowed.", 409));
      await expect(outcome).resolves.toMatchObject({ status: 409 });
    });

    expect(shown("qualified")).toEqual([]);
    expect(shown("proposal")).toEqual([1]);
  });
});
