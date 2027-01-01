import type { Activity } from "./activity";
import type { Stage } from "./stage";

export interface HeadlineFigures {
  openValueCents: number;
  expectedRevenueCents: number;
  wonRevenueCents: number;
  wonCount: number;
}

/** The deals that reached a stage. */
export interface FunnelStep {
  stage: Stage;
  count: number;
  forecastValueCents: number;
  /** A whole percentage of the step before; empty for New and after an empty step. */
  fromPrevious: number | null;
}

export interface LostFigures {
  count: number;
  forecastValueCents: number;
}

/** What was won in one month, named by its first day. */
export interface MonthFigures {
  month: string;
  wonRevenueCents: number;
  wonCount: number;
}

/** The follow-ups not yet done, soonest first in each group. */
export interface FollowUps {
  overdue: Activity[];
  today: Activity[];
  upcoming: Activity[];
}

export interface Dashboard {
  headline: HeadlineFigures;
  funnel: FunnelStep[];
  lost: LostFigures;
  months: MonthFigures[];
  followUps: FollowUps;
  recentActivity: Activity[];
}
