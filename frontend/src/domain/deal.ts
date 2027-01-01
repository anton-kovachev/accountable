import type { Stage } from "./stage";

/** A deal as listed on the records linked to it. */
export interface DealSummary {
  id: number;
  saleName: string;
  organizationId: number;
  mainContactId: number;
  stage: Stage;
  forecastValueCents: number;
  probability: number;
  expectedCloseDate: string;
  actualCloseDate: string | null;
  actualValueCents: number | null;
  cancelledAt: string | null;
}

/** A deal with its names, and what today's date says about it. */
export interface Deal extends DealSummary {
  organizationName: string;
  mainContactName: string;
  mainContactRetired: boolean;
  isLate: boolean;
  canReopen: boolean;
  pipelinePosition: number;
  createdAt: string;
  updatedAt: string;
}

/** A move between stages. There is no earlier stage when the deal was created. */
export interface StageChange {
  id: number;
  dealId: number;
  fromStage: Stage | null;
  toStage: Stage;
  changedAt: string;
}

export interface DealDetail extends Deal {
  stageHistory: StageChange[];
}

/** Changes to a deal. The stage is changed by moving or reopening, never by an edit. */
export interface DealValues {
  saleName: string;
  organizationId: number;
  mainContactId: number;
  forecastValueCents: number;
  /** The stage's usual probability applies to a new deal when left out. */
  probability?: number;
  expectedCloseDate: string;
  /** Only closed deals have one. */
  actualCloseDate?: string;
  /** Only won deals have one. */
  actualValueCents?: number;
}

export interface NewDeal extends DealValues {
  stage: Stage;
}

export interface DealMove {
  stage: Stage;
  /** Left out means the top of the column, null the bottom, and a deal's id above it. */
  beforeDealId?: number | null;
  actualValueCents?: number;
  actualCloseDate?: string;
}

export interface DealReopen {
  stage: Stage;
  expectedCloseDate: string;
  beforeDealId?: number | null;
}
