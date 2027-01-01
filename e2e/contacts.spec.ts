import { expect, test } from "./fixtures";

// The duplicate email is refused on purpose.
test.use({ expectedRefusals: [400] });

test("E2E-03: add, refuse a duplicate email, filter, edit, and open the organization", async ({
  page,
}) => {
  await page.goto("/contacts");
  const table = page.getByRole("table", { name: "Contacts" });
  const rows = table.locator("tbody tr");
  await expect(rows.first()).toBeVisible();

  const add = async (firstName: string, email: string) => {
    await page.getByRole("button", { name: "Add contact" }).click();
    const dialog = page.getByRole("dialog", { name: "Add contact" });
    await dialog.getByLabel("First name").fill(firstName);
    await dialog.getByLabel("Last name").fill("Testperson");
    await dialog.getByLabel("Email").fill(email);
    await dialog.getByLabel("Organization").selectOption({ label: "Harbourline Logistics" });
    await dialog.getByRole("button", { name: "Add contact" }).click();
    return dialog;
  };

  await expect(await add("Zelda", "zelda@e2e.example")).toBeHidden();

  const refused = await add("Quentin", "ZELDA@e2e.example");
  await expect(refused.getByLabel("Email")).toHaveAccessibleDescription(
    "Another contact already uses this email address.",
  );
  await expect(refused.getByLabel("First name")).toHaveValue("Quentin");
  await refused.getByRole("button", { name: "Cancel" }).click();

  const zelda = rows.filter({ hasText: "Zelda Testperson" });
  await page.getByRole("combobox", { name: "Status" }).selectOption("customer");
  await expect(zelda).toHaveCount(0);
  await expect(rows.first()).toContainText("Customer");
  await page.getByRole("combobox", { name: "Status" }).selectOption("lead");
  await expect(zelda).toHaveCount(1);

  await page.getByRole("button", { name: "Edit Zelda Testperson" }).click();
  const editor = page.getByRole("dialog", { name: "Edit Zelda Testperson" });
  await expect(editor).toContainText("Organization: Harbourline Logistics");
  await editor.getByLabel("Occupation").fill("Dispatcher");
  await editor.getByLabel("Status").selectOption("qualified");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(editor).toBeHidden();
  await expect(zelda).toHaveCount(0);

  await page.getByRole("combobox", { name: "Status" }).selectOption("qualified");
  await zelda.getByRole("link", { name: "Harbourline Logistics" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Harbourline Logistics" }),
  ).toBeVisible();
  await expect(page.getByRole("table", { name: "Contacts" })).toContainText("Zelda Testperson");
});
