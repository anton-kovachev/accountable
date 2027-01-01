import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/application/errors";
import { ContactList } from "@/presentation/contacts/contact-list";
import { OrganizationList } from "@/presentation/organizations/organization-list";

import { contact, fakeGateways, organization, renderScreen } from "./render";

const button = (name: string) => screen.getByRole("button", { name });

describe("FE-03: retiring", () => {
  it("explains the effect on linked records before retiring an organization", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.organizations.retire.mockResolvedValue(organization());
    renderScreen(<OrganizationList />, gateways);

    await user.click(await screen.findByRole("button", { name: "Retire Northwind Traders" }));

    const dialog = screen.getByRole("dialog", { name: "Retire Northwind Traders?" });
    expect(dialog).toHaveTextContent("Its contacts and closed deals stay.");
    expect(dialog).toHaveTextContent("No new contacts or deals can be added to it.");
    expect(dialog).toHaveTextContent("Its activities are locked");
    expect(gateways.organizations.retire).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Retire" }));

    expect(gateways.organizations.retire).toHaveBeenCalledWith(1);
    expect(await screen.findByText("Northwind Traders retired.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("explains the effect before retiring a contact, and can be backed out of", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    renderScreen(<ContactList />, gateways);

    await user.click(await screen.findByRole("button", { name: "Retire Zelda Quorn" }));
    const dialog = screen.getByRole("dialog", { name: "Retire Zelda Quorn?" });
    expect(dialog).toHaveTextContent("Their closed deals stay and still show their name.");

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(gateways.contacts.retire).not.toHaveBeenCalled();
  });

  it("lists the open deals that block retirement", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.contacts.retire.mockRejectedValue(
      new ApiError(
        "Zelda Quorn cannot be retired while there are open deals.",
        409,
        {},
        [
          { id: 7, name: "Cold store" },
          { id: 9, name: "Fleet renewal" },
        ],
      ),
    );
    renderScreen(<ContactList />, gateways);
    await user.click(await screen.findByRole("button", { name: "Retire Zelda Quorn" }));

    await user.click(button("Retire"));

    const dialog = await screen.findByRole("dialog", { name: "Zelda Quorn cannot be retired" });
    expect(within(dialog).getByRole("alert")).toHaveTextContent("open deals");
    expect(within(dialog).getByRole("link", { name: "Cold store" })).toHaveAttribute(
      "href",
      "/deals/7",
    );
    expect(within(dialog).getByRole("link", { name: "Fleet renewal" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Retire" })).not.toBeInTheDocument();
  });

  it("offers Restore, and nothing else, on a retired row", async () => {
    const user = userEvent.setup();
    const gateways = fakeGateways();
    gateways.contacts.list.mockImplementation(async ({ includeRetired }) =>
      includeRetired ? [contact({ retiredAt: "2026-06-17T12:00:00Z" })] : [],
    );
    gateways.contacts.restore.mockResolvedValue(contact());
    renderScreen(<ContactList />, gateways);
    expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Include retired" }));

    await user.click(await screen.findByRole("button", { name: "Restore Zelda Quorn" }));
    expect(screen.queryByRole("button", { name: "Edit Zelda Quorn" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retire Zelda Quorn" })).not.toBeInTheDocument();
    expect(gateways.contacts.restore).toHaveBeenCalledWith(1);
  });
});
