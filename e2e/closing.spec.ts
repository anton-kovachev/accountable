import { expect, test } from "./fixtures";
import { addDeal, day } from "./records";

test("E2E-06: close as Won and as Lost, and reopen with a new date", async ({ page }) => {
  await page.goto("/deals");
  await addDeal(page, "Zz Closing win");
  await addDeal(page, "Zz Closing loss");
  await page.reload();
  const rows = page.locator("tbody tr");
  const won = rows.filter({ hasText: "Zz Closing win" });
  const lost = rows.filter({ hasText: "Zz Closing loss" });

  await page.getByRole("button", { name: "Move Zz Closing win to" }).click();
  await page.getByRole("menuitem", { name: "Won" }).click();
  const winning = page.getByRole("dialog", { name: "Close Zz Closing win as Won" });
  await expect(winning.getByLabel("Actual value ($)")).toHaveValue("10000");
  await expect(winning.getByLabel("Close date")).toHaveValue(day());
  await winning.getByLabel("Actual value ($)").fill("9,500");
  await winning.getByRole("button", { name: "Close as Won" }).click();
  await expect(winning).toBeHidden();
  await expect(won).toContainText("Won");
  await expect(won).toContainText("100%");

  await page.getByRole("button", { name: "Move Zz Closing loss to" }).click();
  await page.getByRole("menuitem", { name: "Lost" }).click();
  const losing = page.getByRole("dialog", { name: "Close Zz Closing loss as Lost?" });
  await losing.getByRole("button", { name: "Close as Lost" }).click();
  await expect(losing).toBeHidden();
  await expect(lost).toContainText("Lost");
  await expect(lost).toContainText("0%");

  await won.getByRole("link", { name: "Zz Closing win", exact: true }).click();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("$9,500");
  await expect(details).toContainText("Actual close date");
  const history = page.getByRole("region", { name: "Stage history" });
  await expect(history.getByRole("listitem").filter({ hasText: "Moved from New to Won" }))
    .toHaveCount(1);

  await page.getByRole("button", { name: "Reopen Zz Closing win" }).click();
  const reopen = page.getByRole("dialog", { name: "Reopen Zz Closing win" });
  await reopen.getByLabel("Stage").selectOption("proposal");
  await reopen.getByLabel("New expected close date").fill(day(14));
  await reopen.getByRole("button", { name: "Reopen deal" }).click();
  await expect(reopen).toBeHidden();
  await expect(details).toContainText("Proposal");
  await expect(details).toContainText("50%");
  await expect(details).not.toContainText("Actual value");
  await expect(
    history.getByRole("listitem").filter({ hasText: "Reopened from Won to Proposal" }),
  ).toHaveCount(1);
});
