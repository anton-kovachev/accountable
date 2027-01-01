import { expect, type Page } from "@playwright/test";

/** Records set up through the API, for tests that are about something else. */

async function post(page: Page, path: string, data: object): Promise<{ id: number }> {
  // The server only accepts changes that say they come from the app's own pages.
  const origin = new URL(page.url()).origin;
  const response = await page.request.post(path, { data, headers: { Origin: origin } });
  expect(response.ok(), await response.text()).toBe(true);
  return (await response.json()) as { id: number };
}

export async function patchSettings(page: Page, data: object): Promise<void> {
  const origin = new URL(page.url()).origin;
  const response = await page.request.patch("/api/settings", {
    data,
    headers: { Origin: origin },
  });
  expect(response.ok(), await response.text()).toBe(true);
}

/** The local calendar date the given number of days from today. */
export function day(offset = 0): string {
  const moment = new Date();
  moment.setDate(moment.getDate() + offset);
  const part = (value: number) => String(value).padStart(2, "0");
  return `${moment.getFullYear()}-${part(moment.getMonth() + 1)}-${part(moment.getDate())}`;
}

export async function addOrganization(page: Page, name: string): Promise<number> {
  return (await post(page, "/api/organizations", { name })).id;
}

export async function addContact(
  page: Page,
  organizationId: number,
  firstName: string,
  lastName: string,
): Promise<number> {
  const email = `${firstName}.${lastName}.${organizationId}@e2e.example`.toLowerCase();
  const contact = await post(page, "/api/contacts", {
    organization_id: organizationId,
    first_name: firstName,
    last_name: lastName,
    email,
    status: "lead",
  });
  return contact.id;
}

export async function addActivity(page: Page, data: object): Promise<number> {
  return (await post(page, "/api/activities", { type: "call", ...data })).id;
}

export async function addDeal(
  page: Page,
  saleName: string,
  values: Record<string, unknown> = {},
): Promise<number> {
  const organizationId = await addOrganization(page, `${saleName} Co`);
  const contactId = await addContact(page, organizationId, "Casey", "Buyer");
  const deal = await post(page, "/api/deals", {
    sale_name: saleName,
    organization_id: organizationId,
    main_contact_id: contactId,
    forecast_value_cents: 1_000_000,
    expected_close_date: day(30),
    ...values,
  });
  return deal.id;
}
