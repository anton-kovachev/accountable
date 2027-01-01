import type { Activity, ActivityValues, NewActivity, RecordType } from "@/domain/activity";
import type { Contact, ContactDetail, ContactStatus, ContactValues, NewContact } from "@/domain/contact";
import type { Dashboard } from "@/domain/dashboard";
import type { Deal, DealDetail, DealMove, DealReopen, DealValues, NewDeal } from "@/domain/deal";
import type { Organization, OrganizationDetail, OrganizationValues } from "@/domain/organization";
import type { Pipeline } from "@/domain/pipeline";
import type { Settings } from "@/domain/settings";

export interface OrganizationFilter {
  search?: string;
  includeRetired?: boolean;
}

export interface ContactFilter {
  search?: string;
  status?: ContactStatus;
  includeRetired?: boolean;
}

export interface Include {
  includeRetired?: boolean;
  includeCancelled?: boolean;
}

export interface OrganizationGateway {
  list(filter: OrganizationFilter): Promise<Organization[]>;
  get(id: number, include: Include): Promise<OrganizationDetail>;
  create(values: OrganizationValues): Promise<Organization>;
  update(id: number, values: OrganizationValues): Promise<Organization>;
  retire(id: number): Promise<Organization>;
  restore(id: number): Promise<Organization>;
}

export interface ContactGateway {
  list(filter: ContactFilter): Promise<Contact[]>;
  get(id: number, include: Include): Promise<ContactDetail>;
  create(values: NewContact): Promise<Contact>;
  update(id: number, values: ContactValues): Promise<Contact>;
  retire(id: number): Promise<Contact>;
  restore(id: number): Promise<Contact>;
}

export interface DealFilter {
  search?: string;
  includeCancelled?: boolean;
}

export interface DealGateway {
  list(filter: DealFilter): Promise<Deal[]>;
  get(id: number): Promise<DealDetail>;
  create(values: NewDeal): Promise<Deal>;
  update(id: number, values: DealValues): Promise<Deal>;
  cancel(id: number): Promise<Deal>;
  /** A new main contact is sent only when the old one is retired. */
  restore(id: number, mainContactId?: number): Promise<Deal>;
  move(id: number, move: DealMove): Promise<Deal>;
  reopen(id: number, reopen: DealReopen): Promise<Deal>;
  pipeline(): Promise<Pipeline>;
}

export interface ActivityGateway {
  /** A record's activities and those rolled up into it, newest first. */
  timeline(recordType: RecordType, recordId: number): Promise<Activity[]>;
  add(values: NewActivity): Promise<Activity>;
  update(id: number, values: ActivityValues): Promise<Activity>;
  completeFollowUp(id: number): Promise<Activity>;
}

export interface DashboardGateway {
  get(): Promise<Dashboard>;
}

export interface SettingsGateway {
  get(): Promise<Settings>;
  update(settings: Settings): Promise<Settings>;
}

export interface Gateways {
  organizations: OrganizationGateway;
  contacts: ContactGateway;
  deals: DealGateway;
  activities: ActivityGateway;
  dashboard: DashboardGateway;
  settings: SettingsGateway;
}
