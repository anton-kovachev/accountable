export const ACTIVITY_TYPES = ["note", "call", "email"] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  note: "Note",
  call: "Call",
  email: "Email",
};

/** Who wrote the entry: the salesperson, or the app on a change of stage. */
export type ActivityKind = "user" | "stage_change" | "reopened";

export type RecordType = "organization" | "contact" | "deal";

/** An entry of a timeline. */
export interface Activity {
  id: number;
  kind: ActivityKind;
  /** Entries written by the app have none. */
  type: ActivityType | null;
  salespersonName: string;
  recordType: RecordType;
  recordId: number;
  recordName: string;
  description: string;
  occurredAt: string;
  followUpDate: string | null;
  followUpDone: boolean;
  /** False for the app's own entries, and while the record is closed or retired. */
  editable: boolean;
}

export interface ActivityValues {
  type: ActivityType;
  salespersonName: string;
  /** Now for a new activity, and unchanged for an existing one, when left out. */
  occurredAt?: string;
  description: string;
  followUpDate: string | null;
}

/** Linked to exactly one record. */
export interface NewActivity extends ActivityValues {
  organizationId?: number;
  contactId?: number;
  dealId?: number;
}

export function activityLabel({ kind, type }: Pick<Activity, "kind" | "type">): string {
  if (type) return ACTIVITY_TYPE_LABELS[type];
  return kind === "reopened" ? "Reopened" : "Stage change";
}
