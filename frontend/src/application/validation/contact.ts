import { z } from "zod";

import { CONTACT_STATUSES, type ContactValues, type NewContact } from "@/domain/contact";

// The same pattern as the server's, so both accept the same addresses.
const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

const contactValues = z.object({
  firstName: z.string().trim().min(1, "Enter a first name."),
  lastName: z.string().trim().min(1, "Enter a last name."),
  email: z
    .string()
    .trim()
    .min(1, "Enter an email address.")
    .regex(EMAIL, "Enter a valid email address."),
  phone: optionalText,
  occupation: optionalText,
  status: z.enum(CONTACT_STATUSES),
});

/** For a new contact, an organization must be chosen. */
export const newContactSchema = contactValues.extend({
  organizationId: z
    .string()
    .min(1, "Choose an organization.")
    .transform((value) => Number(value)),
}) satisfies z.ZodType<NewContact>;

/** An existing contact keeps their organization, so an edit drops whatever the form holds. */
export const contactSchema = contactValues satisfies z.ZodType<ContactValues>;

export type ContactFormText = z.input<typeof newContactSchema>;
