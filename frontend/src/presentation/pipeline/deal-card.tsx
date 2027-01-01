"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";

import type { Deal } from "@/domain/deal";
import { isOpenStage } from "@/domain/stage";

import { MoveToMenu } from "../deals/move-to-menu";
import { LateMarker } from "../deals/late-marker";
import { formatMoney, formatPercent, formatShortDate } from "../format";

/** What a card says. The bar compares its forecast value with the largest on the board. */
export function CardBody({ deal, largest }: { deal: Deal; largest: number }) {
  const share = largest > 0 ? (deal.forecastValueCents / largest) * 100 : 0;
  return (
    <>
      <h3>
        <Link className="record" href={`/deals/${deal.id}`} draggable={false}>
          {deal.saleName}
        </Link>
      </h3>
      <p className="muted">{deal.organizationName}</p>
      <p className="value num">{formatMoney(deal.forecastValueCents)}</p>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${share}%` }} />
      </div>
      <p className="meta">
        <span className="num">{formatPercent(deal.probability)}</span> likely
      </p>
      <p className="meta">
        {isOpenStage(deal.stage) || !deal.actualCloseDate ? "Closes " : "Closed "}
        <span className="num">
          {formatShortDate(deal.actualCloseDate ?? deal.expectedCloseDate)}
        </span>
      </p>
      {deal.actualValueCents !== null && (
        <p className="meta">
          Actual <span className="num">{formatMoney(deal.actualValueCents)}</span>
        </p>
      )}
    </>
  );
}

export function DealCard({ deal, largest }: { deal: Deal; largest: number }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
    // It holds a link, so it cannot itself be a button.
    attributes: { role: "group", roleDescription: "card that can be dragged" },
  });

  return (
    <li
      ref={setNodeRef}
      className={isDragging ? "board-card dragging" : "board-card"}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-deal-id={deal.id}
    >
      {/* Only this part drags, so that using the menu and its dialogs never does. */}
      <div
        ref={setActivatorNodeRef}
        className="drag-area"
        {...attributes}
        {...listeners}
        aria-label={deal.saleName}
      >
        <CardBody deal={deal} largest={largest} />
      </div>
      <footer>
        <span>{deal.isLate && <LateMarker />}</span>
        <MoveToMenu deal={deal} />
      </footer>
    </li>
  );
}
