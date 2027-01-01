import { z } from "zod";

import { dollarsToCents } from "@/domain/money";
import { readDigits } from "@/domain/numbers";
import type { OrganizationValues } from "@/domain/organization";

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

const optionalNumber = (parse: (value: string) => number | null, message: string) =>
  z.string().transform((value, context) => {
    if (!value.trim()) return null;
    const parsed = parse(value);
    if (parsed === null) context.addIssue({ code: "custom", message });
    return parsed;
  });

const wholeNumber = (value: string) => {
  const digits = readDigits(value);
  return digits !== null && digits.length <= 12 ? Number(digits) : null;
};

/** Checks the text in the organization form and turns it into values to save. */
export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Enter a name."),
  address: optionalText,
  businessType: optionalText,
  website: optionalText,
  industry: optionalText,
  notes: optionalText,
  averageRevenue5yCents: optionalNumber(dollarsToCents, "Enter an amount in dollars."),
  averageEmployeeCount5y: optionalNumber(wholeNumber, "Enter a whole number."),
}) satisfies z.ZodType<OrganizationValues>;

export type OrganizationFormText = z.input<typeof organizationSchema>;
