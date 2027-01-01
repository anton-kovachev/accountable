"use client";

import { useState } from "react";

import type { Deal, DealMove } from "@/domain/deal";
import type { Pipeline } from "@/domain/pipeline";
import { isOpenStage, STAGE_LABELS, type OpenStage, type Stage } from "@/domain/stage";

import { useMoveDeal } from "./use-deals";
import { usePipeline } from "./use-pipeline";

/** Where a card is shown. A null `beforeDealId` is the bottom of the column. */
export interface Placement {
  dealId: number;
  stage: Stage;
  beforeDealId: number | null;
}

/** What dropping a card asks for. */
export type DropOutcome =
  | { kind: "none" }
  | { kind: "move"; move: DealMove }
  | { kind: "won" }
  | { kind: "lost" }
  | { kind: "reopen"; stage: OpenStage }
  | { kind: "refused"; message: string };

/**
 * The card that a dropped one goes above, or null for the bottom of the column.
 *
 * Within its own column a card takes the place of the one it is dropped on. Coming from
 * another column it goes above that card, or below it when dropped on its lower half.
 */
export function dropBefore(
  column: Deal[],
  dealId: number,
  overId: number | null,
  lowerHalf: boolean,
): number | null {
  if (overId === null) return null;
  const from = column.findIndex((card) => card.id === dealId);
  if (overId === dealId) return column[from + 1]?.id ?? null;
  const over = column.findIndex((card) => card.id === overId);
  const after = from >= 0 ? from < over : lowerHalf;
  const others = column.filter((card) => card.id !== dealId);
  const index = others.findIndex((card) => card.id === overId);
  return others[after ? index + 1 : index]?.id ?? null;
}

/** Decides what a drop means. `column` is the one the card was dropped in. */
export function planDrop(
  deal: Deal,
  column: Deal[],
  stage: Stage,
  beforeDealId: number | null,
): DropOutcome {
  if (stage === deal.stage) {
    const index = column.findIndex((card) => card.id === deal.id);
    const unmoved =
      beforeDealId === deal.id || beforeDealId === (column[index + 1]?.id ?? null);
    return unmoved ? { kind: "none" } : { kind: "move", move: { stage, beforeDealId } };
  }
  if (!isOpenStage(deal.stage)) {
    if (!isOpenStage(stage)) {
      const message = `A closed deal cannot move to ${STAGE_LABELS[stage]}. Reopen it first.`;
      return { kind: "refused", message };
    }
    if (!deal.canReopen) {
      return { kind: "refused", message: `${deal.saleName} can no longer be reopened.` };
    }
    return { kind: "reopen", stage: stage as OpenStage };
  }
  if (stage === "won" || stage === "lost") return { kind: stage };
  return { kind: "move", move: { stage, beforeDealId } };
}

/** The board with one card shown somewhere else. Totals stay as the server sent them. */
export function placeCard(pipeline: Pipeline, placement: Placement): Pipeline {
  const { dealId, stage, beforeDealId } = placement;
  const card = pipeline.columns
    .flatMap((column) => column.cards)
    .find((each) => each.id === dealId);
  if (!card) return pipeline;
  return {
    ...pipeline,
    columns: pipeline.columns.map((column) => {
      const cards = column.cards.filter((each) => each.id !== dealId);
      if (column.stage === stage) {
        const found = cards.findIndex((each) => each.id === beforeDealId);
        cards.splice(found < 0 ? cards.length : found, 0, { ...card, stage });
      }
      return { ...column, cards };
    }),
  };
}

/** The board as shown, which can run ahead of the server while a card is being moved. */
export function useBoardMoves() {
  const { data, error, refetch } = usePipeline();
  const move = useMoveDeal();
  const [held, setHeld] = useState<Placement | null>(null);

  return {
    pipeline: data && held ? placeCard(data, held) : data,
    error,
    refetch,
    /** Shows a card where it was dropped, while a dialog asks for the rest. */
    hold: setHeld,
    putBack: () => setHeld(null),
    /** Sends a move. A refused card goes back, and the refusal is thrown. */
    async send(dealId: number, request: DealMove) {
      setHeld({ dealId, stage: request.stage, beforeDealId: request.beforeDealId ?? null });
      try {
        await move.mutateAsync({ id: dealId, move: request });
      } finally {
        setHeld(null);
      }
    },
  };
}
