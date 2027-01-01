import { expect, test } from "./fixtures";

// Each link's label, path, and page heading.
const SECTIONS = [
  ["Organizations", "/organizations", "Organizations"],
  ["Contacts", "/contacts", "Contacts"],
  ["Deals", "/deals", "Deals"],
  // The board is headed by a sentence about the open deals.
  ["Pipeline", "/pipeline", /open deals? with a forecast value/],
  ["Settings", "/settings", "Settings"],
  ["Dashboard", "/", "Dashboard"],
] as const;

test("E2E-01: the dashboard is the landing page and every link opens its page", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();

  const navigation = page.getByRole("navigation", { name: "Main" });
  for (const [label, path, heading] of SECTIONS) {
    await navigation.getByRole("link", { name: label }).click();

    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(navigation.getByRole("link", { name: label })).toHaveAttribute(
      "aria-current",
      "page",
    );
  }
});
