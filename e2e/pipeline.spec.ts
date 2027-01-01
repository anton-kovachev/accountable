import type { Locator, Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { addContact, addDeal, addOrganization, day } from "./records";

const column = (page: Page, stage: string) => page.getByRole("region", { name: stage });
const card = (page: Page, saleName: string) => page.getByRole("group", { name: saleName });

/** The sale names at the top of a column, in the order shown. */
const top = (page: Page, stage: string, count: number) => async () =>
  (await column(page, stage).locator("li[data-deal-id] h3").allTextContents()).slice(0, count);

async function total(page: Page, stage: string, label: "Forecast" | "Expected"): Promise<number> {
  const figure = column(page, stage).locator("dl div").filter({ hasText: label }).locator("dd");
  return Number((await figure.innerText()).replace(/[$,]/g, ""));
}

/** Drags a card with the mouse, letting go on the given part of the target. */
async function drag(page: Page, from: Locator, to: Locator, part: "upper" | "lower" = "upper") {
  await from.scrollIntoViewIfNeeded();
  const start = await from.boundingBox();
  const end = await to.boundingBox();
  if (!start || !end) throw new Error("Nothing to drag between");
  // Hold it by the middle, so that the card is where the pointer is.
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    end.x + end.width / 2,
    end.y + end.height * (part === "upper" ? 0.3 : 0.7),
    { steps: 15 },
  );
  await page.mouse.up();
  // While the card settles into place it covers what is under it.
  await expect(page.locator(".board-card.lifted")).toHaveCount(0);
}

// Tall enough for the cards being dragged to be on screen together.
test.use({ viewport: { width: 1440, height: 1000 } });

test("E2E-08: a card dragged to another stage changes the deal, and stays put", async ({
  page,
}) => {
  await page.goto("/pipeline");
  await addDeal(page, "Zz Board anchor", { stage: "qualified" });
  await addDeal(page, "Zz Board lead", { stage: "qualified" });
  await addDeal(page, "Zz Board mover", { stage: "new" });
  await page.reload();

  const summary = page.getByRole("heading", { level: 1 });
  const before = {
    summary: await summary.innerText(),
    from: await total(page, "New", "Forecast"),
    to: await total(page, "Qualified", "Forecast"),
    expected: await total(page, "Qualified", "Expected"),
  };

  await drag(page, card(page, "Zz Board mover"), card(page, "Zz Board anchor"));

  await expect(page.getByText("Zz Board mover moved to Qualified.")).toBeVisible();
  const order = ["Zz Board lead", "Zz Board mover", "Zz Board anchor"];
  await expect.poll(top(page, "Qualified", 3)).toEqual(order);
  await expect(card(page, "Zz Board mover")).toContainText("25% likely");
  expect(await total(page, "New", "Forecast")).toBe(before.from - 10_000);
  expect(await total(page, "Qualified", "Forecast")).toBe(before.to + 10_000);
  expect(await total(page, "Qualified", "Expected")).toBe(before.expected + 2_500);
  await expect(summary).not.toHaveText(before.summary);

  await page.reload();
  await expect.poll(top(page, "Qualified", 3)).toEqual(order);

  await page.goto("/deals");
  // Typing before the list is there would be typing before the page can listen.
  await expect(page.getByRole("link", { name: "Zz Board mover", exact: true })).toBeVisible();
  await page.getByRole("searchbox", { name: "Search deals" }).fill("Zz Board mover");
  const row = page.locator("tbody tr");
  // The old rows stay until the search results arrive.
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Qualified");
  await expect(row).toContainText("25%");
  await row.getByRole("link", { name: "Zz Board mover", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Stage history" }).getByText("Moved from New to Qualified"),
  ).toBeVisible();
});

test("E2E-09: reorder, close as Won after thinking twice, and drag back", async ({ page }) => {
  await page.goto("/pipeline");
  // Each new deal goes to the top, so they are added from the bottom up.
  await addDeal(page, "Zz Order three", { stage: "proposal" });
  await addDeal(page, "Zz Order two", { stage: "proposal" });
  await addDeal(page, "Zz Order one", { stage: "proposal" });
  await page.reload();

  // Held by its name, which is a link: dragging must not follow it.
  await drag(
    page,
    card(page, "Zz Order one").getByRole("link"),
    card(page, "Zz Order three"),
    "lower",
  );
  const reordered = ["Zz Order two", "Zz Order three", "Zz Order one"];
  await expect.poll(top(page, "Proposal", 3)).toEqual(reordered);
  await page.reload();
  await expect.poll(top(page, "Proposal", 3)).toEqual(reordered);
  await expect(page).toHaveURL("/pipeline");

  const wonHeading = column(page, "Won").getByRole("heading", { name: "Won" });
  const dialog = page.getByRole("dialog", { name: "Close Zz Order two as Won" });
  await drag(page, card(page, "Zz Order two"), wonHeading);
  await expect(dialog.getByLabel("Actual value ($)")).toHaveValue("10000");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(top(page, "Proposal", 3)).toEqual(reordered);

  await drag(page, card(page, "Zz Order two"), wonHeading);
  await dialog.getByRole("button", { name: "Close as Won" }).click();
  await expect(dialog).toBeHidden();
  const won = column(page, "Won").getByRole("group", { name: "Zz Order two" });
  await expect(won).toContainText("Actual $10,000");
  await expect(column(page, "Proposal").getByRole("group", { name: "Zz Order two" })).toHaveCount(
    0,
  );

  // A closed deal cannot change sides.
  await drag(page, won, column(page, "Lost").getByRole("heading", { name: "Lost" }));
  await expect(
    page.getByText("A closed deal cannot move to Lost. Reopen it first."),
  ).toBeVisible();
  await expect(won).toBeVisible();

  await drag(page, won, card(page, "Zz Order three"));
  const reopen = page.getByRole("dialog", { name: "Reopen Zz Order two" });
  await expect(reopen.getByLabel("Stage")).toHaveValue("proposal");
  await reopen.getByLabel("New expected close date").fill(day(45));
  await reopen.getByRole("button", { name: "Reopen deal" }).click();
  await expect(reopen).toBeHidden();
  await expect
    .poll(top(page, "Proposal", 3))
    .toEqual(["Zz Order two", "Zz Order three", "Zz Order one"]);
});

test("E2E-10: add a deal in a column, and move it with the keyboard only", async ({ page }) => {
  await page.goto("/pipeline");
  const organization = await addOrganization(page, "Zz Keys Co");
  await addContact(page, organization, "Kit", "Typist");
  await page.reload();

  await page.getByRole("button", { name: "Add deal in Negotiation" }).click();
  const add = page.getByRole("dialog", { name: "Add deal" });
  await expect(add.getByLabel("Stage")).toHaveValue("negotiation");
  await add.getByLabel("Sale name").fill("Zz Keyboard deal");
  await add.getByLabel("Organization").selectOption({ label: "Zz Keys Co" });
  await add.getByLabel("Main contact").selectOption({ label: "Kit Typist" });
  await add.getByLabel("Forecast value ($)").fill("8000");
  await add.getByLabel("Expected close date").fill(day(60));
  await add.getByRole("button", { name: "Add deal" }).click();
  await expect(add).toBeHidden();
  await expect.poll(top(page, "Negotiation", 1)).toEqual(["Zz Keyboard deal"]);

  // Pick the card up, carry it one column to the left, and put it down.
  const moved = card(page, "Zz Keyboard deal");
  await moved.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Zz Keyboard deal is over Negotiation.")).toBeAttached();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Zz Keyboard deal is over Proposal.")).toBeAttached();
  await page.keyboard.press("Space");
  await expect(page.getByText("Zz Keyboard deal moved to Proposal.")).toBeVisible();
  await expect(column(page, "Proposal").getByRole("group", { name: "Zz Keyboard deal" })).toHaveCount(
    1,
  );

  // The same with the card's menu, after which the keyboard is still on the card.
  const menu = page.getByRole("button", { name: "Move Zz Keyboard deal to" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.press("q");
  await expect(page.getByRole("menuitem", { name: "Qualified" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(top(page, "Qualified", 1)).toEqual(["Zz Keyboard deal"]);
  await expect(menu).toBeFocused();
});
