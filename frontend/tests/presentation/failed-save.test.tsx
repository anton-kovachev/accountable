import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/application/errors";
import { DealList } from "@/presentation/deals/deal-list";
import { OrganizationDetail } from "@/presentation/organizations/organization-detail";

import { fakeGateways, organization, renderScreen } from "./render";

const down = () => new ApiError("The server could not be reached.", 500);

describe("FE-01: a save that fails while nothing can be reloaded", () => {
  it("keeps a detail page's dialog and what was typed in it", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.organizations.get.mockResolvedValue({
      ...organization(),
      contacts: [],
      deals: [],
    });
    renderScreen(<OrganizationDetail id={1} />, gateways);
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog");
    const name = within(dialog).getByRole("textbox", { name: "Name" });
    await user.clear(name);
    await user.type(name, "Northwind Group");
    gateways.organizations.get.mockRejectedValue(down());
    gateways.organizations.update.mockRejectedValue(down());

    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    // The page's own message, behind the dialog, shows that the reload has failed.
    expect(await screen.findByRole("button", { name: "Try again", hidden: true })).toBeVisible();
    expect(name).toBeInTheDocument();
    expect(name).toHaveValue("Northwind Group");
  });

  it("keeps a dialog opened from a table row and what was typed in it", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    renderScreen(<DealList />, gateways);
    await user.click(await screen.findByRole("button", { name: /Move .* to/ }));
    await user.click(screen.getByRole("menuitem", { name: "Won" }));
    const value = screen.getByRole("textbox", { name: "Actual value ($)" });
    await user.clear(value);
    await user.type(value, "11000");
    gateways.deals.list.mockRejectedValue(down());
    gateways.deals.move.mockRejectedValue(down());

    await user.click(screen.getByRole("button", { name: "Close as Won" }));

    expect(await screen.findByRole("button", { name: "Try again", hidden: true })).toBeVisible();
    expect(value).toBeInTheDocument();
    expect(value).toHaveValue("11000");
  });
});
