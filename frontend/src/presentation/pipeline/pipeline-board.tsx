"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type Over,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useLayoutEffect, useRef, useState, type FocusEvent } from "react";

import { errorMessage } from "@/application/errors";
import { dropBefore, planDrop, useBoardMoves } from "@/application/pipeline-moves";
import type { Deal, DealMove } from "@/domain/deal";
import { STAGE_LABELS, type OpenStage, type Stage } from "@/domain/stage";

import { DealForm } from "../deals/deal-form";
import { LostDialog } from "../deals/lost-dialog";
import { ReopenDialog } from "../deals/reopen-dialog";
import { WonDialog } from "../deals/won-dialog";
import { Modal } from "../shared/confirm-dialog";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";
import { BoardSummary } from "./board-summary";
import { boardCollisions } from "./collisions";
import { CardBody } from "./deal-card";
import { BoardColumn } from "./pipeline-column";

/** The dialog a drop opens, with where the card was dropped. */
type DropDialog = { deal: Deal; beforeDealId: number | null } & (
  | { kind: "won" }
  | { kind: "lost" }
  | { kind: "reopen"; stage: OpenStage }
);

const stageOf = (over: Over | null) => (over?.data.current?.stage ?? null) as Stage | null;

/** Keeps the keyboard on a card after moving it has put it in another column. */
function useFocusFollowsCard() {
  const board = useRef<HTMLDivElement>(null);
  const focused = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const previous = focused.current;
    // Only a card that was taken away, and took the keyboard with it, is followed.
    if (!previous || previous.isConnected || document.activeElement !== document.body) return;
    const card = board.current?.querySelector<HTMLElement>(
      `[data-deal-id="${previous.dataset.dealId}"]`,
    );
    if (!card) return;
    const target = card.querySelector("footer button") ?? card.querySelector(".drag-area");
    (target as HTMLElement | null)?.focus();
    focused.current = card;
  });

  return {
    ref: board,
    onFocusCapture(event: FocusEvent) {
      // A card's menu and dialogs are not inside it on the page, so they change nothing.
      const card = event.target.closest<HTMLElement>("[data-deal-id]");
      if (card) focused.current = card;
    },
  };
}

export function PipelineBoard() {
  const moves = useBoardMoves();
  const notify = useToast();
  const [dragged, setDragged] = useState<Deal | null>(null);
  const [targeted, setTargeted] = useState<Stage | null>(null);
  const [dialog, setDialog] = useState<DropDialog | null>(null);
  const [adding, setAdding] = useState<Stage | null>(null);
  const focus = useFocusFollowsCard();
  const sensors = useSensors(
    // A click is not a drag, and a touch that moves at once is scrolling the board.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const { pipeline } = moves;
  if (!pipeline) {
    return moves.error ? (
      <ErrorState error={moves.error} onRetry={() => void moves.refetch()} />
    ) : (
      <Loading />
    );
  }

  const cards = pipeline.columns.flatMap((column) => column.cards);
  const largest = Math.max(0, ...cards.map((card) => card.forecastValueCents));
  const find = (id: unknown) => cards.find((card) => card.id === id);

  function send(deal: Deal, request: DealMove) {
    moves.send(deal.id, request).then(
      () => {
        if (request.stage !== deal.stage) {
          notify(`${deal.saleName} moved to ${STAGE_LABELS[request.stage]}.`);
        }
      },
      (error: unknown) => notify(errorMessage(error), "failed"),
    );
  }

  function drop({ active, over }: DragEndEvent) {
    setDragged(null);
    setTargeted(null);
    const deal = find(active.id);
    const stage = stageOf(over);
    if (!deal || !over || !stage) return;
    const column = pipeline?.columns.find((each) => each.stage === stage)?.cards ?? [];
    const moved = active.rect.current.translated;
    const lowerHalf = !!moved && moved.top + moved.height / 2 > over.rect.top + over.rect.height / 2;
    const overId = typeof over.id === "number" ? over.id : null;
    const beforeDealId = dropBefore(column, deal.id, overId, lowerHalf);
    const outcome = planDrop(deal, column, stage, beforeDealId);
    if (outcome.kind === "move") {
      send(deal, outcome.move);
    } else if (outcome.kind === "refused") {
      notify(outcome.message, "failed");
    } else if (outcome.kind !== "none") {
      moves.hold({ dealId: deal.id, stage, beforeDealId });
      setDialog({ ...outcome, deal, beforeDealId });
    }
  }

  function closeDialog() {
    setDialog(null);
    moves.putBack();
  }

  const nameOf = (id: unknown) => find(id)?.saleName ?? "The card";
  const columnOf = (over: Over | null) => {
    const stage = stageOf(over);
    return stage ? STAGE_LABELS[stage] : "no column";
  };

  return (
    <>
      <BoardSummary totals={pipeline.openTotals} onAdd={() => setAdding("new")} />
      <DndContext
        id="pipeline"
        sensors={sensors}
        collisionDetection={boardCollisions}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
            onDragOver: ({ active, over }) => `${nameOf(active.id)} is over ${columnOf(over)}.`,
            onDragEnd: ({ active, over }) =>
              `${nameOf(active.id)} was dropped on ${columnOf(over)}.`,
            onDragCancel: ({ active }) => `${nameOf(active.id)} was put back.`,
          },
        }}
        onDragStart={({ active }) => setDragged(find(active.id) ?? null)}
        onDragOver={({ over }: DragOverEvent) => setTargeted(stageOf(over))}
        onDragEnd={drop}
        onDragCancel={() => {
          setDragged(null);
          setTargeted(null);
        }}
      >
        <div className="board" {...focus}>
          {pipeline.columns.map((column) => (
            <BoardColumn
              key={column.stage}
              column={column}
              largest={largest}
              targeted={column.stage === targeted}
              onAdd={() => setAdding(column.stage)}
            />
          ))}
        </div>
        <DragOverlay>
          {dragged && (
            <div className={`board-card lifted stage-${dragged.stage}`}>
              <CardBody deal={dragged} largest={largest} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {dialog?.kind === "won" && (
        <WonDialog deal={dialog.deal} beforeDealId={dialog.beforeDealId} onClose={closeDialog} />
      )}
      {dialog?.kind === "lost" && (
        <LostDialog deal={dialog.deal} beforeDealId={dialog.beforeDealId} onClose={closeDialog} />
      )}
      {dialog?.kind === "reopen" && (
        <ReopenDialog
          deal={dialog.deal}
          initialStage={dialog.stage}
          beforeDealId={dialog.beforeDealId}
          onClose={closeDialog}
        />
      )}
      {adding && (
        <Modal title="Add deal" onClose={() => setAdding(null)}>
          <DealForm initialStage={adding} onDone={() => setAdding(null)} />
        </Modal>
      )}
    </>
  );
}
