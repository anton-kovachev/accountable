import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MoveToMenu } from "@/presentation/deals/move-to-menu";

import { deal, fakeGateways, renderScreen } from "./render";

async function choose(stage: "Won" | "Lost") {
  const gateways = fakeGateways();
  renderScreen(<MoveToMenu deal={deal()} />, gateways);
  await userEvent.click(screen.getByRole("button", { name: "Move Fleet renewal to" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: stage }));
  const dialog = await screen.findByRole("dialog", { name: new RegExp(`as ${stage}`) });
  return { gateways, dialog: within(dialog) };
}

describe("FE-06: closing a deal", () => {
  beforeEach(() => {
    // Only the date is fixed; timers still run.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 5, 17, 9, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("fills the Won dialog with the forecast value and today", async () => {
    const { gateways, dialog } = await choose("Won");

    expect(dialog.getByLabelText("Actual value ($)")).toHaveValue("12500");
    expect(dialog.getByLabelText("Close date")).toHaveValue("2026-06-17");
    expect(gateways.deals.move).not.toHaveBeenCalled();

    await userEvent.clear(dialog.getByLabelText("Actual value ($)"));
    await userEvent.type(dialog.getByLabelText("Actual value ($)"), "11,999.50");
    await userEvent.click(dialog.getByRole("button", { name: "Close as Won" }));

    expect(gateways.deals.move).toHaveBeenCalledWith(1, {
      stage: "won",
      actualValueCents: 1_199_950,
      actualCloseDate: "2026-06-17",
    });
  });

  it("will not close as Won without an actual value", async () => {
    const { gateways, dialog } = await choose("Won");

    await userEvent.clear(dialog.getByLabelText("Actual value ($)"));
    await userEvent.click(dialog.getByRole("button", { name: "Close as Won" }));

    expect(await dialog.findByText("Enter the actual value.")).toBeInTheDocument();
    expect(gateways.deals.move).not.toHaveBeenCalled();
  });

  it("confirms Lost with a close date", async () => {
    const { gateways, dialog } = await choose("Lost");

    await userEvent.click(dialog.getByRole("button", { name: "Close as Lost" }));

    expect(gateways.deals.move).toHaveBeenCalledWith(1, {
      stage: "lost",
      actualCloseDate: "2026-06-17",
    });
  });

  it.each(["Won", "Lost"] as const)("sends nothing when %s is cancelled", async (stage) => {
    const { gateways, dialog } = await choose(stage);

    await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(gateways.deals.move).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Move Fleet renewal to" })).toHaveFocus();
  });
});
