import type { Locator, Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { addDeal, day } from "./records";

const timeline = (page: Page) => page.getByRole("region", { name: "Activity" });
const entry = (page: Page, text: string): Locator =>
  timeline(page).getByRole("listitem").filter({ hasText: text });

async function add(page: Page, description: string, followUp?: string) {
  await timeline(page).getByRole("button", { name: "Add activity" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Description").fill(description);
  if (followUp) await form.getByLabel("Follow-up date (optional)").fill(followUp);
  await form.getByRole("button", { name: "Add activity" }).click();
  await expect(form).toBeHidden();
  await expect(entry(page, description)).toBeVisible();
}

async function edit(page: Page, description: string, changed: string) {
  await entry(page, description).getByRole("button", { name: "Edit" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Description").fill(changed);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await expect(entry(page, changed)).toBeVisible();
}

test("E2E-12: notes on each record, and a stage change, appear on the right timelines", async ({
  page,
}) => {
  await page.goto("/deals");
  const dealId = await addDeal(page, "Zz Timeline", { stage: "proposal" });
  await page.goto(`/deals/${dealId}`);
  await expect(timeline(page).getByText("No activity yet.")).toBeVisible();

  await add(page, "Deal note");
  await edit(page, "Deal note", "Deal note, edited");
  await page.getByRole("button", { name: "Move Zz Timeline to" }).click();
  await page.getByRole("menuitem", { name: "Negotiation" }).click();
  const stageChange = "Moved from Proposal to Negotiation";
  await expect(entry(page, stageChange)).toBeVisible();

  await page.getByRole("link", { name: "Casey Buyer", exact: true }).first().click();
  await add(page, "Contact note");
  await edit(page, "Contact note", "Contact note, edited");

  await page.getByRole("link", { name: "Zz Timeline Co", exact: true }).first().click();
  await add(page, "Organization note");
  await edit(page, "Organization note", "Organization note, edited");

  // The organization shows everything.
  await expect(timeline(page).getByRole("listitem")).toHaveCount(4);
  for (const text of ["Deal note, edited", "Contact note, edited", stageChange]) {
    await expect(entry(page, text)).toBeVisible();
  }

  // The contact shows their own and their deal's.
  await page.getByRole("link", { name: "Casey Buyer", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Casey Buyer");
  await expect(timeline(page).getByRole("listitem")).toHaveCount(3);
  await expect(entry(page, "Organization note")).toHaveCount(0);

  // The deal shows only its own.
  await page.goto(`/deals/${dealId}`);
  await expect(timeline(page).getByRole("listitem")).toHaveCount(2);
  await expect(entry(page, "Deal note, edited")).toBeVisible();
  await expect(entry(page, stageChange)).toBeVisible();
});

test("E2E-13: a follow-up on a closed deal is locked but can be marked done", async ({
  page,
}) => {
  await page.goto("/deals");
  const dealId = await addDeal(page, "Zz Follow up", { stage: "negotiation" });
  await page.goto(`/deals/${dealId}`);
  await add(page, "Chase the signature", day(7));

  await page.getByRole("button", { name: "Move Zz Follow up to" }).click();
  await page.getByRole("menuitem", { name: "Lost" }).click();
  await page.getByRole("button", { name: "Close as Lost" }).click();

  const locked = entry(page, "Chase the signature");
  await expect(locked.getByText("Read-only")).toBeVisible();
  await expect(locked.getByRole("button", { name: "Edit" })).toHaveCount(0);
  await expect(timeline(page).getByRole("button", { name: "Add activity" })).toHaveCount(0);
  await locked.getByRole("button", { name: "Mark done" }).click();

  await expect(page.getByText("Follow-up marked done.")).toBeVisible();
  await page.reload();
  await expect(locked.getByText("Done", { exact: true })).toBeVisible();
  await expect(locked.getByRole("button", { name: "Mark done" })).toHaveCount(0);
});
