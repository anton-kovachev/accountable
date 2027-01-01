import type { DealSummary } from "./deal";

export const CONTACT_STATUSES = ["lead", "qualified", "customer"] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};

/** What the salesperson enters about a contact. */
export interface ContactValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  occupation: string | null;
  status: ContactStatus;
}

/** A new contact also says where they work, which never changes afterwards. */
export interface NewContact extends ContactValues {
  organizationId: number;
}

export interface Contact extends NewContact {
  id: number;
  organizationName: string;
  retiredAt: string | null;
}

export interface ContactDetail extends Contact {
  deals: DealSummary[];
}

export function fullName(contact: Pick<Contact, "firstName" | "lastName">): string {
  return `${contact.firstName} ${contact.lastName}`;
}
