import { expect, test } from "./fixtures";
import { addDeal, day, patchSettings } from "./records";

test("E2E-07: change the name and periods; the header and allowed actions follow", async ({
  page,
}) => {
  await page.goto("/settings");
  const header = page.getByRole("banner");
  await expect(header).toContainText("Sam Carter");
  // Closed ten days ago: inside the usual 30-day period, outside a 5-day one.
  await addDeal(page, "Zz Period deal", { stage: "lost", actual_close_date: day(-10) });

  const name = page.getByLabel("Your name");
  const retention = page.getByLabel("Days closed deals stay on the board");
  const reopening = page.getByLabel("Days closed deals can be reopened");
  const save = page.getByRole("button", { name: "Save settings" });

  try {
    await reopening.fill("0");
    await save.click();
    await expect(reopening).toHaveAccessibleDescription(
      "Enter a whole number of days, 1 or more.",
    );

    await name.fill("Robin Vale");
    await retention.fill("7");
    await reopening.fill("5");
    await save.click();
    await expect(header).toContainText("Robin Vale");
    await page.reload();
    await expect(name).toHaveValue("Robin Vale");
    await expect(retention).toHaveValue("7");

    await page.goto("/deals");
    await page.getByRole("searchbox", { name: "Search deals" }).fill("Zz Period");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Reopen Zz Period deal" })).toHaveCount(0);

    await page.goto("/settings");
    await reopening.fill("10");
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: "Settings saved." })).toBeVisible();
    await page.goto("/deals");
    await page.getByRole("searchbox", { name: "Search deals" }).fill("Zz Period");
    await expect(page.getByRole("button", { name: "Reopen Zz Period deal" })).toBeVisible();
  } finally {
    // Other tests share this database.
    await patchSettings(page, {
      salesperson_name: "Sam Carter",
      closed_deal_retention_days: 30,
      deal_reopening_days: 30,
    });
  }
});
