import { z } from "zod";

import { ACTIVITY_TYPES, type ActivityValues } from "@/domain/activity";

const fields = z.object({
  type: z.enum(ACTIVITY_TYPES),
  salespersonName: z.string().trim().min(1, "Enter the salesperson's name."),
  /** A local date and time, as a date-and-time box holds it: "2026-06-17T14:30". */
  occurredAt: z.string().min(1, "Enter when it happened."),
  followUpDate: z.string(),
  description: z.string().trim().min(1, "Enter a description."),
});

export type ActivityFormText = z.input<typeof fields>;

export const activitySchema = fields
  .superRefine((values, context) => {
    // Both start with a date written year first, so they compare as text.
    if (values.followUpDate && values.followUpDate < values.occurredAt.slice(0, 10)) {
      context.addIssue({
        code: "custom",
        path: ["followUpDate"],
        message: "The follow-up cannot be before the activity.",
      });
    }
  })
  .transform((values) => ({
    ...values,
    occurredAt: new Date(values.occurredAt).toISOString(),
    followUpDate: values.followUpDate || null,
  })) satisfies z.ZodType<ActivityValues>;
