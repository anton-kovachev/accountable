import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { Deal } from "@/domain/deal";
import { DealList } from "@/presentation/deals/deal-list";

import { contact, deal, fakeGateways, renderScreen } from "./render";

async function showDeal(changes: Partial<Deal> = {}, gateways = fakeGateways()) {
  gateways.deals.list.mockResolvedValue([deal(changes)]);
  renderScreen(<DealList />, gateways);
  await screen.findByRole("link", { name: "Fleet renewal" });
  return gateways;
}

const button = (name: string | RegExp) => screen.queryByRole("button", { name });

const CANCELLED = "2026-06-10T09:00:00Z";

describe("FE-05: what a deal's row shows and offers", () => {
  it("marks a late deal", async () => {
    await showDeal({ isLate: true });

    expect(screen.getByText("Late")).toBeInTheDocument();
  });

  it("does not mark a deal that is on time", async () => {
    await showDeal();

    expect(screen.queryByText("Late")).not.toBeInTheDocument();
  });

  it("offers Move to on an open deal, to every other stage", async () => {
    const gateways = await showDeal({ stage: "proposal" });

    expect(button("Reopen Fleet renewal")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Move Fleet renewal to" }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "New",
      "Qualified",
      "Negotiation",
      "Won",
      "Lost",
    ]);

    await userEvent.click(screen.getByRole("menuitem", { name: "Qualified" }));

    expect(gateways.deals.move).toHaveBeenCalledWith(1, { stage: "qualified" });
  });

  it("offers Reopen on a closed deal within the period", async () => {
    await showDeal({ stage: "won", canReopen: true, actualCloseDate: "2026-06-01" });

    expect(button("Reopen Fleet renewal")).toBeInTheDocument();
    expect(button("Move Fleet renewal to")).not.toBeInTheDocument();
  });

  it("offers neither once the reopening period has passed", async () => {
    await showDeal({ stage: "lost", canReopen: false, actualCloseDate: "2026-01-01" });

    expect(button("Reopen Fleet renewal")).not.toBeInTheDocument();
    expect(button("Move Fleet renewal to")).not.toBeInTheDocument();
  });

  it("asks before cancelling, with Cancel deal and Keep deal", async () => {
    const gateways = await showDeal();

    await userEvent.click(screen.getByRole("button", { name: "Cancel deal Fleet renewal" }));
    const dialog = screen.getByRole("dialog", { name: "Cancel Fleet renewal?" });
    expect(dialog).toHaveTextContent("including won revenue if it was Won");
    expect(dialog).toHaveTextContent("activities are locked");
    expect(within(dialog).getAllByRole("button").map((item) => item.textContent)).toEqual([
      "Keep deal",
      "Cancel deal",
    ]);

    await userEvent.click(within(dialog).getByRole("button", { name: "Keep deal" }));
    expect(gateways.deals.cancel).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel deal Fleet renewal" }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel deal" }),
    );
    expect(gateways.deals.cancel).toHaveBeenCalledWith(1);
  });

  it("asks for a new main contact when the old one is retired", async () => {
    const gateways = fakeGateways();
    gateways.contacts.list.mockResolvedValue([
      contact({ id: 2, firstName: "Ivo", lastName: "Marsh" }),
      contact({ id: 3, firstName: "Other", lastName: "Firm", organizationId: 9 }),
    ]);
    await showDeal({ cancelledAt: CANCELLED, mainContactRetired: true }, gateways);

    await userEvent.click(screen.getByRole("button", { name: "Restore Fleet renewal" }));
    const dialog = screen.getByRole("dialog", { name: "Restore Fleet renewal" });
    const choice = await within(dialog).findByLabelText("New main contact");
    expect(
      within(choice)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Choose a contact", "Ivo Marsh"]);
    expect(within(dialog).getByRole("button", { name: "Keep cancelled" })).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Restore deal" }));
    expect(dialog).toHaveTextContent("Choose a new main contact.");
    expect(gateways.deals.restore).not.toHaveBeenCalled();

    await userEvent.selectOptions(choice, "Ivo Marsh");
    await userEvent.click(within(dialog).getByRole("button", { name: "Restore deal" }));
    expect(gateways.deals.restore).toHaveBeenCalledWith(1, 2);
  });

  it("says to add a contact first when the organization has no other", async () => {
    const gateways = fakeGateways();
    gateways.contacts.list.mockResolvedValue([]);
    await showDeal({ cancelledAt: CANCELLED, mainContactRetired: true }, gateways);

    await userEvent.click(screen.getByRole("button", { name: "Restore Fleet renewal" }));

    const link = await screen.findByRole("link", { name: "Contacts page" });
    expect(link).toHaveAttribute("href", "/contacts");
    expect(button("Restore deal")).not.toBeInTheDocument();
    expect(button("Keep cancelled")).toBeInTheDocument();
  });

  it.each<[string, Partial<Deal>]>([
    ["its main contact is active", { mainContactRetired: false }],
    ["it is closed", { mainContactRetired: true, stage: "won" }],
  ])("restores at once when %s", async (_, changes) => {
    const gateways = await showDeal({ cancelledAt: CANCELLED, ...changes });

    await userEvent.click(screen.getByRole("button", { name: "Restore Fleet renewal" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(gateways.deals.restore).toHaveBeenCalledWith(1, undefined);
  });
});
