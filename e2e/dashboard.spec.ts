import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { addDeal, day } from "./records";

const region = (page: Page, name: string) => page.getByRole("region", { name });

/** The number shown under a headline label, as a plain number. */
async function headline(page: Page, label: string): Promise<number> {
  const value = region(page, "Headline figures")
    .locator("dl > div", { has: page.getByText(label, { exact: true }) })
    .locator("dd");
  return Number((await value.innerText()).replace(/[$,]/g, ""));
}

async function figures(page: Page) {
  await expect(region(page, "Headline figures")).toBeVisible();
  const funnelRow = (stage: string) =>
    region(page, "Sales funnel").getByRole("row").filter({ hasText: stage }).getByRole("cell");
  const thisMonth = (name: string) => region(page, name).getByRole("listitem").last().innerText();
  return {
    openValue: await headline(page, "Open pipeline"),
    expected: await headline(page, "Expected revenue"),
    wonRevenue: await headline(page, "Won this month"),
    wonCount: await headline(page, "Deals won this month"),
    newReached: Number(await funnelRow("New").nth(1).innerText()),
    wonReached: Number(await funnelRow("Won").nth(1).innerText()),
    revenueChart: await thisMonth("Won revenue by month"),
    countChart: await thisMonth("Deals won by month"),
  };
}

test("E2E-14: winning a deal and adding a follow-up change the dashboard", async ({ page }) => {
  await page.goto("/");
  const dealId = await addDeal(page, "Zz Dashboard sale", { forecast_value_cents: 2_500_000 });
  await page.reload();
  const before = await figures(page);

  await page.goto(`/deals/${dealId}`);
  await page.getByRole("button", { name: "Add activity" }).click();
  const add = page.getByRole("dialog", { name: "Add activity" });
  await add.getByLabel("Description").fill("Agreed the order by phone.");
  await add.getByLabel("Follow-up date").fill(day());
  await add.getByRole("button", { name: "Add activity" }).click();
  await expect(add).toBeHidden();

  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await page.getByRole("button", { name: "Move Zz Dashboard sale to" }).click();
  await page.getByRole("menuitem", { name: "Won" }).click();
  const winning = page.getByRole("dialog", { name: "Close Zz Dashboard sale as Won" });
  await winning.getByRole("button", { name: "Close as Won" }).click();
  await expect(winning).toBeHidden();

  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect
    .poll(async () => (await figures(page)).wonCount)
    .toBe(before.wonCount + 1);
  const after = await figures(page);
  expect(after.openValue).toBe(before.openValue - 25_000);
  expect(after.expected).toBeLessThan(before.expected);
  expect(after.wonRevenue).toBe(before.wonRevenue + 25_000);
  expect(after.newReached).toBe(before.newReached);
  expect(after.wonReached).toBe(before.wonReached + 1);
  expect(after.revenueChart).not.toBe(before.revenueChart);
  expect(after.countChart).not.toBe(before.countChart);
  // The drawings are there as well as the figures read out from them.
  await expect(region(page, "Won revenue by month").locator("svg circle")).toHaveCount(12);
  await expect(region(page, "Deals won by month").locator("svg").first()).toBeVisible();

  const today = region(page, "Follow-ups").getByRole("list", { name: "Today" });
  const followUp = today.getByRole("listitem").filter({ hasText: "Agreed the order by phone." });
  await expect(followUp).toContainText("Zz Dashboard sale");
  const recent = region(page, "Recent activity");
  await expect(
    recent.getByRole("row").filter({ hasText: "Agreed the order by phone." }),
  ).toHaveCount(1);
  await expect(recent).toContainText("Moved from New to Won");

  await followUp
    .getByRole("button", { name: "Mark done: Agreed the order by phone." })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Follow-up marked done." }))
    .toBeVisible();
  await expect(
    region(page, "Follow-ups").getByText("Agreed the order by phone."),
  ).toHaveCount(0);
});
