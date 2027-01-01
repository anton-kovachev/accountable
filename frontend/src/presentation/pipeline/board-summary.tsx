import type { Totals } from "@/domain/pipeline";

import { formatCount, formatMoney } from "../format";

/** The open deals in one sentence, next to the way to add another. */
export function BoardSummary({ totals, onAdd }: { totals: Totals; onAdd: () => void }) {
  return (
    <div className="board-head">
      <h1>
        <span className="num">{formatCount(totals.count)}</span> open{" "}
        {totals.count === 1 ? "deal" : "deals"} with a forecast value of{" "}
        <span className="num">{formatMoney(totals.forecastValueCents)}</span> and expected revenue
        of <span className="num">{formatMoney(totals.expectedRevenueCents)}</span>.
      </h1>
      <button type="button" className="button primary" onClick={onAdd}>
        Add deal
      </button>
    </div>
  );
}
