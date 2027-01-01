import type { Deal } from "./deal";
import type { Stage } from "./stage";

export interface Totals {
  count: number;
  forecastValueCents: number;
  expectedRevenueCents: number;
}

export interface PipelineColumn {
  stage: Stage;
  totals: Totals;
  /** Only the Won column has one. */
  actualValueCents: number | null;
  /** Top first. */
  cards: Deal[];
}

export interface Pipeline {
  columns: PipelineColumn[];
  openTotals: Totals;
}
