import { z } from "zod";

import type { NewDeal } from "@/domain/deal";
import { centsToDollars, dollarsToCents } from "@/domain/money";
import { isOpenStage, OPEN_STAGES, STAGES } from "@/domain/stage";

const AMOUNT_HINT = `Enter an amount in dollars, such as 1500 or ${centsToDollars(150_050)}.`;

/** An amount typed in dollars, or nothing. */
const optionalAmount = z
  .string()
  .trim()
  .transform((text, context) => {
    if (!text) return undefined;
    const cents = dollarsToCents(text);
    if (cents === null) {
      context.addIssue({ code: "custom", message: AMOUNT_HINT });
      return z.NEVER;
    }
    return cents;
  });

const amount = (missing: string) =>
  z
    .string()
    .trim()
    .min(1, missing)
    .transform((text, context) => {
      const cents = dollarsToCents(text);
      if (cents === null) {
        context.addIssue({ code: "custom", message: AMOUNT_HINT });
        return z.NEVER;
      }
      return cents;
    });

const probability = z
  .string()
  .trim()
  .refine((text) => text === "" || (/^\d+$/.test(text) && Number(text) <= 100), {
    message: "Enter a whole number from 0 to 100.",
  })
  .transform((text) => (text === "" ? undefined : Number(text)));

const chosen = (message: string) => z.string().min(1, message).transform(Number);

const date = (missing: string) => z.string().min(1, missing);

const fields = z.object({
  saleName: z.string().trim().min(1, "Enter a sale name."),
  organizationId: chosen("Choose an organization."),
  mainContactId: chosen("Choose a main contact."),
  stage: z.enum(STAGES),
  forecastValueCents: amount("Enter the forecast value."),
  probability,
  expectedCloseDate: date("Enter the expected close date."),
  actualCloseDate: z.string(),
  actualValueCents: optionalAmount,
});

/** A deal form. Only the values that belong to the deal's stage are sent. */
export const dealSchema = fields
  .superRefine((values, context) => {
    if (values.stage === "won" && values.actualValueCents === undefined) {
      context.addIssue({
        code: "custom",
        path: ["actualValueCents"],
        message: "Enter the actual value.",
      });
    }
  })
  .transform(({ actualCloseDate, actualValueCents, ...values }) => ({
    ...values,
    actualCloseDate: isOpenStage(values.stage) ? undefined : actualCloseDate || undefined,
    actualValueCents: values.stage === "won" ? actualValueCents : undefined,
  })) satisfies z.ZodType<NewDeal>;

export type DealFormText = z.input<typeof fields>;

/**
 * An existing deal already has these, and a box left empty would be saved as no change. So a
 * probability is required, and so is a closed deal's close date.
 */
export const dealEditSchema = dealSchema
  .refine((values) => values.probability !== undefined, {
    path: ["probability"],
    message: "Enter the probability.",
  })
  .refine((values) => isOpenStage(values.stage) || values.actualCloseDate !== undefined, {
    path: ["actualCloseDate"],
    message: "Enter the close date.",
  });

export const wonSchema = z.object({
  actualValueCents: amount("Enter the actual value."),
  actualCloseDate: date("Enter the close date."),
});

export const lostSchema = z.object({ actualCloseDate: date("Enter the close date.") });

/** Today is passed in, so the check does not depend on when the module was loaded. */
export const reopenSchema = (today: string) =>
  z.object({
    stage: z.enum(OPEN_STAGES),
    expectedCloseDate: date("Enter the new expected close date.").refine(
      (day) => day === "" || day >= today,
      "Choose today or a later date.",
    ),
  });
