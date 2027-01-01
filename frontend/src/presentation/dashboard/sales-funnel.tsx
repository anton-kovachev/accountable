import type { CSSProperties } from "react";

import { bandWidths } from "@/application/dashboard-view-model";
import type { FunnelStep, LostFigures } from "@/domain/dashboard";
import { STAGE_LABELS } from "@/domain/stage";

import { formatCount, formatMoney, formatPercent } from "../format";
import { EmptyState } from "../shared/states";

/** The funnel is drawn by hand, so that its numbers line up beside the shape. */
export function SalesFunnel({ steps, lost }: { steps: FunnelStep[]; lost: LostFigures }) {
  const bands = bandWidths(steps.map((step) => step.count));
  return (
    <section className="panel funnel" aria-label="Sales funnel">
      <h2>Sales funnel</h2>
      {steps.every((step) => step.count === 0) ? (
        <EmptyState message="No deals yet." />
      ) : (
        <div className="steps" role="table" aria-label="Deals that reached each stage">
          <div className="step head" role="row">
            <span role="columnheader">Stage</span>
            <span aria-hidden="true" />
            <span role="columnheader">Deals</span>
            <span role="columnheader">Forecast value</span>
            <span role="columnheader">From previous</span>
          </div>
          {steps.map((step, i) => {
            const band = bands[i] ?? { top: 0, bottom: 0 };
            return (
              <div key={step.stage} className={`step stage-${step.stage}`} role="row">
                <span role="cell">{STAGE_LABELS[step.stage]}</span>
                <span className="shape" aria-hidden="true">
                  <i
                    style={
                      {
                        "--top": `${band.top / 2}%`,
                        "--bottom": `${band.bottom / 2}%`,
                      } as CSSProperties
                    }
                  />
                </span>
                <span className="num" role="cell">
                  {formatCount(step.count)}
                </span>
                <span className="num" role="cell">
                  {formatMoney(step.forecastValueCents)}
                </span>
                <span className="num" role="cell">
                  {step.fromPrevious === null ? "" : formatPercent(step.fromPrevious)}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <p className="lost-deals">
        Lost: <span className="num">{formatCount(lost.count)}</span>{" "}
        {lost.count === 1 ? "deal" : "deals"},{" "}
        <span className="num">{formatMoney(lost.forecastValueCents)}</span>
      </p>
    </section>
  );
}
