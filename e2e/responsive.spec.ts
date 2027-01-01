import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { addActivity, addContact, addDeal, addOrganization, day } from "./records";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const overflow = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

/** Searches a list, sorts it both ways, and returns the card titles each time. */
async function sortedBothWays(page: Page, list: string, search: string, column: string) {
  const cards = page.getByRole("list", { name: list });
  await expect(cards).toBeVisible();
  await expect(page.locator("table")).toHaveCount(0);
  await page.getByRole("searchbox", { name: `Search ${list.toLowerCase()}` }).fill(search);
  const titles = cards.getByRole("heading", { level: 3 });
  await expect(titles).toHaveCount(2);

  const sort = page.getByRole("combobox", { name: "Sort by" });
  await sort.selectOption({ label: `${column}, high to low` });
  const falling = await titles.allInnerTexts();
  await sort.selectOption({ label: `${column}, low to high` });
  const rising = await titles.allInnerTexts();
  return { falling, rising };
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

const DASHBOARD_PANELS = [
  "Headline figures",
  "Follow-ups",
  "Sales funnel",
  "Won revenue by month",
  "Deals won by month",
  "Recent activity",
];

async function panelBoxes(page: Page) {
  return Promise.all(
    DASHBOARD_PANELS.map(async (name) => {
      const box = await page.getByRole("region", { name }).boundingBox();
      if (!box) throw new Error(`The ${name} panel is not shown.`);
      return box;
    }),
  );
}

test("E2E-15: no page overflows sideways, and the dashboard panels stack in order", async ({
  page,
}) => {
  await page.goto("/");
  // Long words are what usually push a page wider than the screen.
  const long = "Zzunbrokennamethatgoesonandonandon";
  const organizationId = await addOrganization(page, `${long} Holdings`);
  const contactId = await addContact(page, organizationId, long, long);
  const dealId = await addDeal(page, `${long} renewal`, {
    organization_id: organizationId,
    main_contact_id: contactId,
    forecast_value_cents: 123_456_789_00,
  });
  await addActivity(page, {
    deal_id: dealId,
    description: `Discussed ${long}${long}`,
    follow_up_date: day(),
  });

  const pages = [
    "/",
    "/organizations",
    `/organizations/${organizationId}`,
    "/contacts",
    `/contacts/${contactId}`,
    "/deals",
    `/deals/${dealId}`,
    "/pipeline",
    "/settings",
  ];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.getByText("Loading...")).toHaveCount(0);
      expect(await overflow(page), `${path} at ${width}px`).toBe(0);
    }

    await page.goto("/");
    await expect(page.getByRole("region", { name: "Recent activity" })).toBeVisible();
    const boxes = await panelBoxes(page);
    const [figures, followUps, funnel, revenue, count, recent] = boxes;
    if (width === 390) {
      const tops = boxes.map((box) => box.y);
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(new Set(tops).size).toBe(tops.length);
    } else {
      // The funnel and follow-ups share a row, and so do the two charts.
      expect(funnel.y).toBe(followUps.y);
      expect(funnel.x).toBeLessThan(followUps.x);
      expect(funnel.width).toBeGreaterThan(followUps.width);
      expect(revenue.y).toBe(count.y);
      expect(figures.y).toBeLessThan(funnel.y);
      expect(funnel.y).toBeLessThan(revenue.y);
      expect(revenue.y).toBeLessThan(recent.y);
    }
  }
});

test("E2E-11: on a narrow screen the lists are cards and the board scrolls", async ({
  page,
}) => {
  await page.goto("/organizations");
  const organization = await addOrganization(page, "Zz Slim Alpha");
  await addOrganization(page, "Zz Slim Beta");
  await addContact(page, organization, "Zzslim", "Ada");
  await addContact(page, organization, "Zzslim", "Bea");
  await addDeal(page, "Zz Thin first");
  await addDeal(page, "Zz Thin second");
  await page.reload();

  expect(await sortedBothWays(page, "Organizations", "Zz Slim", "Name")).toEqual({
    falling: ["Zz Slim Beta", "Zz Slim Alpha"],
    rising: ["Zz Slim Alpha", "Zz Slim Beta"],
  });
  await expect(button(page, "Retire Zz Slim Alpha")).toBeVisible();
  await button(page, "Edit Zz Slim Alpha").click();
  const edit = page.getByRole("dialog", { name: "Edit Zz Slim Alpha" });
  await edit.getByLabel("Industry").fill("Freight");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(page.getByRole("list", { name: "Organizations" })).toContainText("Freight");
  expect(await overflow(page)).toBe(0);

  await page.goto("/contacts");
  expect(await sortedBothWays(page, "Contacts", "Zzslim", "Name")).toEqual({
    falling: ["Zzslim Bea", "Zzslim Ada"],
    rising: ["Zzslim Ada", "Zzslim Bea"],
  });
  await expect(button(page, "Edit Zzslim Ada")).toBeVisible();
  await expect(button(page, "Retire Zzslim Ada")).toBeVisible();
  expect(await overflow(page)).toBe(0);

  await page.goto("/deals");
  expect(await sortedBothWays(page, "Deals", "Zz Thin", "Sale")).toEqual({
    falling: ["Zz Thin second", "Zz Thin first"],
    rising: ["Zz Thin first", "Zz Thin second"],
  });
  await expect(button(page, "Edit Zz Thin first")).toBeVisible();
  await expect(button(page, "Cancel deal Zz Thin first")).toBeVisible();
  await button(page, "Move Zz Thin first to").tap();
  await page.getByRole("menuitem", { name: "Qualified" }).tap();
  await expect(page.getByRole("list", { name: "Deals" })).toContainText("Qualified");
  expect(await overflow(page)).toBe(0);

  // The board is wider than the screen; the page around it is not.
  await page.goto("/pipeline");
  const board = page.locator(".board");
  const first = page.getByRole("region", { name: "New" });
  const last = page.getByRole("region", { name: "Lost" });
  await expect(first).toBeInViewport();
  await expect(last).not.toBeInViewport();
  expect((await first.boundingBox())?.width).toBeGreaterThan(300);
  expect(await board.evaluate((each) => each.scrollWidth > each.clientWidth)).toBe(true);
  await board.evaluate((each) => each.scrollTo({ left: each.scrollWidth }));
  await expect(last).toBeInViewport();
  await expect(first).not.toBeInViewport();
  expect(await overflow(page)).toBe(0);
});
