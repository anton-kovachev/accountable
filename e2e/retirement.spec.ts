import { expect, test } from "./fixtures";

// Retiring a record with open deals is refused on purpose.
test.use({ expectedRefusals: [409] });

test("E2E-04: retirement is blocked by open deals, and can be undone", async ({ page }) => {
  // Harbourline and Maria Lopez have an open deal in the sample data.
  for (const [path, list, name] of [
    ["/organizations", "organizations", "Harbourline Logistics"],
    ["/contacts", "contacts", "Maria Lopez"],
  ] as const) {
    await page.goto(path);
    await page.getByRole("searchbox", { name: `Search ${list}` }).fill(name);
    await page.getByRole("button", { name: `Retire ${name}` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retire" }).click();

    const blocked = page.getByRole("dialog", { name: `${name} cannot be retired` });
    await expect(blocked.getByRole("link", { name: "Fleet route planning" })).toBeVisible();
    await blocked.getByRole("button", { name: "Close" }).click();
  }

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByRole("dialog").getByLabel("Name", { exact: true }).fill("Zz Retiring Co");
  await page.getByRole("dialog").getByRole("button", { name: "Add organization" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("First name").fill("Rory");
  await form.getByLabel("Last name").fill("Retiring");
  await form.getByLabel("Email").fill("rory@e2e.example");
  await form.getByLabel("Organization").selectOption({ label: "Zz Retiring Co" });
  await form.getByRole("button", { name: "Add contact" }).click();
  await expect(form).toBeHidden();

  for (const [path, list, name] of [
    ["/contacts", "contacts", "Rory Retiring"],
    ["/organizations", "organizations", "Zz Retiring Co"],
  ] as const) {
    await page.goto(path);
    const search = page.getByRole("searchbox", { name: `Search ${list}` });
    await search.fill(name);
    const rows = page.locator("tbody tr");

    await page.getByRole("button", { name: `Retire ${name}` }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retire" }).click();
    await expect(rows).toHaveCount(0);

    await page.getByRole("checkbox", { name: "Include retired" }).check();
    await expect(rows).toContainText("Retired");

    await page.getByRole("button", { name: `Restore ${name}` }).click();
    await expect(page.getByRole("button", { name: `Retire ${name}` })).toBeVisible();
    await page.getByRole("checkbox", { name: "Include retired" }).uncheck();
    await expect(rows).toHaveCount(1);
  }
});
