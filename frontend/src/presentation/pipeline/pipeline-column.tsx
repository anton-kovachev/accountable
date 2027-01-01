"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import type { PipelineColumn } from "@/domain/pipeline";
import { STAGE_LABELS } from "@/domain/stage";

import { formatMoney } from "../format";
import { DealCard } from "./deal-card";

interface ColumnProps {
  column: PipelineColumn;
  largest: number;
  /** A card is being dragged over this column. */
  targeted: boolean;
  onAdd: () => void;
}

function Total({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="num">{formatMoney(cents)}</dd>
    </div>
  );
}

export function BoardColumn({ column, largest, targeted, onAdd }: ColumnProps) {
  const { stage, totals, actualValueCents, cards } = column;
  const { setNodeRef } = useDroppable({ id: `column-${stage}`, data: { stage } });
  const heading = `column-${stage}-heading`;

  return (
    <section
      ref={setNodeRef}
      className={`column stage-${stage}${targeted ? " targeted" : ""}`}
      aria-labelledby={heading}
    >
      <header>
        <h2 id={heading}>{STAGE_LABELS[stage]}</h2>
        <div className="meter" aria-hidden="true">
          <i />
        </div>
        <dl>
          <Total label="Forecast" cents={totals.forecastValueCents} />
          <Total label="Expected" cents={totals.expectedRevenueCents} />
          {actualValueCents !== null && <Total label="Actual" cents={actualValueCents} />}
        </dl>
      </header>
      <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        <ul>
          {cards.map((card) => (
            <DealCard key={card.id} deal={card} largest={largest} />
          ))}
        </ul>
      </SortableContext>
      <button
        type="button"
        className="button add"
        aria-label={`Add deal in ${STAGE_LABELS[stage]}`}
        onClick={onAdd}
      >
        Add deal
      </button>
    </section>
  );
}
