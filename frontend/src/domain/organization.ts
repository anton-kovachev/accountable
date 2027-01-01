import type { Contact } from "./contact";
import type { DealSummary } from "./deal";

/** What the salesperson enters about an organization. */
export interface OrganizationValues {
  name: string;
  address: string | null;
  businessType: string | null;
  website: string | null;
  industry: string | null;
  notes: string | null;
  averageRevenue5yCents: number | null;
  averageEmployeeCount5y: number | null;
}

export interface Organization extends OrganizationValues {
  id: number;
  retiredAt: string | null;
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[];
  deals: DealSummary[];
}
