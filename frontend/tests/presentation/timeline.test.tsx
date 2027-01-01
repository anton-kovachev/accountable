import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/application/errors";
import type { Activity } from "@/domain/activity";
import { Timeline } from "@/presentation/activities/timeline";

import { activity, fakeGateways, renderScreen } from "./render";

const locked = activity({
  id: 1,
  description: "Call back about the quote.",
  followUpDate: "2026-06-20",
  editable: false,
});
const open = activity({ id: 2, type: "call", description: "Spoke to the buyer." });
const moved = activity({
  id: 3,
  kind: "stage_change",
  type: null,
  description: "Moved from Proposal to Won",
  editable: false,
});

async function timeline(entries: Activity[], canAdd = true) {
  const gateways = fakeGateways();
  gateways.activities.timeline.mockResolvedValue(entries);
  renderScreen(<Timeline recordType="deal" recordId={7} canAdd={canAdd} />, gateways);
  await screen.findByRole("heading", { name: "Activity" });
  if (entries.length) await screen.findAllByRole("listitem");
  return gateways;
}

const entry = (text: string) => within(screen.getByText(text).closest("li") as HTMLElement);

describe("FE-08: timelines", () => {
  it("shows a locked entry as read-only and still offers Mark done", async () => {
    const gateways = await timeline([locked], false);
    const found = entry(locked.description);

    expect(found.getByText("Read-only")).toBeVisible();
    expect(found.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add activity" })).toBeNull();
    await userEvent.click(found.getByRole("button", { name: "Mark done" }));

    expect(gateways.activities.completeFollowUp).toHaveBeenCalledWith(1);
    expect(await screen.findByText("Follow-up marked done.")).toBeVisible();
  });

  it("offers Edit only where the entry can be changed", async () => {
    await timeline([open, moved]);

    expect(entry(open.description).getByRole("button", { name: "Edit" })).toBeVisible();
    expect(entry(open.description).queryByText("Read-only")).toBeNull();
    expect(entry(moved.description).getByText("Stage change")).toBeVisible();
    expect(entry(moved.description).queryByRole("button")).toBeNull();
    expect(entry(moved.description).queryByText("Read-only")).toBeNull();
  });

  it("shows a finished follow-up without Mark done", async () => {
    await timeline([{ ...locked, followUpDone: true }]);

    expect(entry(locked.description).getByText("Done")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Mark done" })).toBeNull();
  });

  it("says when there is nothing to show", async () => {
    await timeline([]);

    expect(await screen.findByText("No activity yet.")).toBeVisible();
  });

  it("adds an activity to the record, and keeps what was typed if it is refused", async () => {
    const gateways = await timeline([]);
    gateways.activities.add.mockRejectedValueOnce(new ApiError("This deal is closed.", 409));
    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));
    const form = within(await screen.findByRole("dialog"));
    await userEvent.type(await form.findByLabelText("Description"), "Sent the quote.");

    await userEvent.click(form.getByRole("button", { name: "Add activity" }));

    expect(await form.findByRole("alert")).toHaveTextContent("This deal is closed.");
    expect(form.getByLabelText("Description")).toHaveValue("Sent the quote.");
    await userEvent.click(form.getByRole("button", { name: "Add activity" }));
    expect(await screen.findByText("Activity added.")).toBeVisible();
    expect(gateways.activities.add).toHaveBeenLastCalledWith({
      dealId: 7,
      type: "note",
      salespersonName: "Sam Carter",
      description: "Sent the quote.",
      followUpDate: null,
    });
  });

  it("refuses a follow-up before the day of the activity", async () => {
    const gateways = await timeline([open]);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const form = within(await screen.findByRole("dialog"));

    fireEvent.change(form.getByLabelText("Follow-up date (optional)"), {
      target: { value: "2026-06-01" },
    });
    await userEvent.click(form.getByRole("button", { name: "Save" }));

    expect(await form.findByText("The follow-up cannot be before the activity.")).toBeVisible();
    expect(gateways.activities.update).not.toHaveBeenCalled();
  });
});
