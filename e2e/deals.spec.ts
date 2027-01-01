import { expect, test } from "./fixtures";
import { addContact, addOrganization, day } from "./records";

test("E2E-05: add, search, edit, cancel, restore, and follow a person who moves", async ({
  page,
}) => {
  await page.goto("/deals");
  const rows = page.locator("tbody tr");
  const search = page.getByRole("searchbox", { name: "Search deals" });
  // A late deal from the sample data.
  await expect(rows.filter({ hasText: "Document archive move" })).toContainText("Late");

  const first = await addOrganization(page, "Zz Dock Co");
  await addContact(page, first, "Dana", "Mover");
  await addContact(page, first, "Eli", "Stayer");
  await page.reload();

  await page.getByRole("button", { name: "Add deal" }).click();
  const add = page.getByRole("dialog", { name: "Add deal" });
  await add.getByLabel("Sale name").fill("Zz Dock upgrade");
  await add.getByLabel("Organization").selectOption({ label: "Zz Dock Co" });
  await add.getByLabel("Main contact").selectOption({ label: "Dana Mover" });
  await add.getByLabel("Forecast value ($)").fill("12,500");
  await add.getByLabel("Expected close date").fill(day(-3));
  await add.getByRole("button", { name: "Add deal" }).click();
  await expect(add).toBeHidden();

  await search.fill("zz dock");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("$12,500");
  await expect(rows).toContainText("10%");
  await expect(rows).toContainText("Late");

  await page.getByRole("button", { name: "Edit Zz Dock upgrade" }).click();
  const edit = page.getByRole("dialog", { name: "Edit Zz Dock upgrade" });
  await edit.getByLabel("Forecast value ($)").fill("15000.50");
  await edit.getByLabel("Probability (%)").fill("40");
  await edit.getByLabel("Expected close date").fill(day(20));
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(rows).toContainText("$15,000.50");
  await expect(rows).toContainText("40%");
  await expect(rows).not.toContainText("Late");

  await page.getByRole("button", { name: "Cancel deal Zz Dock upgrade" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel deal" }).click();
  await expect(rows).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Include cancelled" }).check();
  await expect(rows).toContainText("Cancelled");
  await page.getByRole("button", { name: "Restore Zz Dock upgrade" }).click();
  await expect(page.getByRole("button", { name: "Move Zz Dock upgrade to" })).toBeVisible();
  await expect(rows).not.toContainText("Cancelled");

  // Dana leaves: someone else takes the deal over, then Dana is retired and added again.
  await page.getByRole("button", { name: "Edit Zz Dock upgrade" }).click();
  await edit.getByLabel("Main contact").selectOption({ label: "Eli Stayer" });
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(rows).toContainText("Eli Stayer");

  await addOrganization(page, "Zz New Employer");
  await page.goto("/contacts");
  await page.getByRole("searchbox", { name: "Search contacts" }).fill("Dana Mover");
  await page.getByRole("button", { name: "Retire Dana Mover" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Retire" }).click();
  await expect(page.getByRole("button", { name: "Retire Dana Mover" })).toHaveCount(0);

  await page.getByRole("button", { name: "Add contact" }).click();
  const person = page.getByRole("dialog", { name: "Add contact" });
  await person.getByLabel("First name").fill("Dana");
  await person.getByLabel("Last name").fill("Mover");
  await person.getByLabel("Email").fill("dana@new-employer.example");
  await person.getByLabel("Organization").selectOption({ label: "Zz New Employer" });
  await person.getByRole("button", { name: "Add contact" }).click();
  await expect(person).toBeHidden();
  await expect(page.locator("tbody tr").filter({ hasText: "Zz New Employer" })).toHaveCount(1);

  // A cancelled deal whose main contact is then retired needs a new one to come back.
  await page.goto("/deals");
  await search.fill("zz dock");
  await page.getByRole("button", { name: "Cancel deal Zz Dock upgrade" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel deal" }).click();
  await expect(rows).toHaveCount(0);

  await addContact(page, first, "Finn", "Successor");
  await page.goto("/contacts");
  await page.getByRole("searchbox", { name: "Search contacts" }).fill("Eli Stayer");
  await page.getByRole("button", { name: "Retire Eli Stayer" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Retire" }).click();
  await expect(page.getByRole("button", { name: "Retire Eli Stayer" })).toHaveCount(0);

  await page.goto("/deals");
  await search.fill("zz dock");
  await page.getByRole("checkbox", { name: "Include cancelled" }).check();
  await page.getByRole("button", { name: "Restore Zz Dock upgrade" }).click();
  const restore = page.getByRole("dialog", { name: "Restore Zz Dock upgrade" });
  await restore.getByLabel("New main contact").selectOption({ label: "Finn Successor" });
  await restore.getByRole("button", { name: "Restore deal" }).click();
  await expect(restore).toBeHidden();
  await expect(rows).toContainText("Finn Successor");
  await expect(rows).not.toContainText("Cancelled");
});
