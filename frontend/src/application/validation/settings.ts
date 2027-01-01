import { z } from "zod";

import type { Settings } from "@/domain/settings";

const days = z
  .string()
  .trim()
  .refine((text) => /^\d+$/.test(text) && Number(text) >= 1, {
    message: "Enter a whole number of days, 1 or more.",
  })
  .transform(Number);

export const settingsSchema = z.object({
  salespersonName: z.string().trim().min(1, "Enter your name."),
  closedDealRetentionDays: days,
  dealReopeningDays: days,
}) satisfies z.ZodType<Settings>;

export type SettingsFormText = z.input<typeof settingsSchema>;
