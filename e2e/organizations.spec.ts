import { expect, test } from "./fixtures";

test("E2E-02: add, search, sort, edit, refresh, and open an organization", async ({ page }) => {
  await page.goto("/organizations");
  const table = page.getByRole("table", { name: "Organizations" });
  const rows = table.locator("tbody tr");
  await expect(rows.first()).toBeVisible();

  for (const [name, revenue] of [
    ["Zz Test Small", "1000"],
    ["Zz Test Large", "99000000000"],
  ] as const) {
    await page.getByRole("button", { name: "Add organization" }).click();
    const dialog = page.getByRole("dialog", { name: "Add organization" });
    await dialog.getByLabel("Name", { exact: true }).fill(name);
    await dialog.getByLabel("Industry").fill("Testing");
    await dialog.getByLabel("Average revenue, last 5 years ($)").fill(revenue);
    await dialog.getByRole("button", { name: "Add organization" }).click();
    await expect(dialog).toBeHidden();
  }

  await page.getByRole("searchbox", { name: "Search organizations" }).fill("zz test");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Zz Test Large");

  await table.getByRole("button", { name: "Average revenue" }).click();
  await expect(rows.first()).toContainText("Zz Test Small");
  await table.getByRole("button", { name: "Average revenue" }).click();
  await expect(rows.first()).toContainText("$99,000,000,000");

  await page.getByRole("button", { name: "Edit Zz Test Small" }).click();
  const editor = page.getByRole("dialog", { name: "Edit Zz Test Small" });
  await editor.getByLabel("Address").fill("4 Sample Street");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByText("Organization saved.")).toBeVisible();

  await page.reload();
  await page.getByRole("searchbox", { name: "Search organizations" }).fill("zz test small");
  await expect(rows).toHaveCount(1);
  await table.getByRole("link", { name: "Zz Test Small" }).click();

  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await expect(page.getByRole("heading", { level: 1, name: "Zz Test Small" })).toBeVisible();
  const details = page.getByRole("region", { name: "Details" });
  await expect(details).toContainText("4 Sample Street");
  await expect(details).toContainText("$1,000");
});
