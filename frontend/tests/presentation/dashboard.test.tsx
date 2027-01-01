import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { DashboardView } from "@/presentation/dashboard/dashboard-view";

import { activity, dashboard, fakeGateways, renderScreen } from "./render";

const panel = (name: string) => screen.findByRole("region", { name });

function cells(row: HTMLElement) {
  return within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}

function shown(changes: Parameters<typeof dashboard>[0]) {
  const gateways = fakeGateways();
  gateways.dashboard.get.mockResolvedValue(dashboard(changes));
  renderScreen(<DashboardView />, gateways);
  return gateways;
}

describe("FE-09: the dashboard", () => {
  it("says that it is loading", () => {
    const gateways = fakeGateways();
    gateways.dashboard.get.mockReturnValue(new Promise(() => {}));

    renderScreen(<DashboardView />, gateways);

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows what went wrong and can try again", async () => {
    const gateways = fakeGateways();
    gateways.dashboard.get.mockRejectedValueOnce(new Error("Failed to fetch"));
    renderScreen(<DashboardView />, gateways);

    const alert = await screen.findByRole("alert");
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await panel("Headline figures")).toHaveTextContent("Open pipeline$301,000");
  });

  it("shows the figures, the funnel, and what was won each month", async () => {
    shown({});

    const figures = await panel("Headline figures");
    expect(figures).toHaveTextContent("Expected revenue$152,980");
    expect(figures).toHaveTextContent("Won this month$65,300");
    expect(figures).toHaveTextContent("Deals won this month3");

    const funnel = await panel("Sales funnel");
    expect(within(funnel).getAllByRole("row").slice(1, 3).map(cells)).toEqual([
      ["New", "8", "$800", ""],
      ["Qualified", "6", "$600", "75%"],
    ]);
    expect(funnel).toHaveTextContent("Lost: 2 deals, $13,700");

    const revenue = await panel("Won revenue by month");
    expect(within(revenue).getAllByRole("listitem")).toHaveLength(12);
    expect(revenue).toHaveTextContent("December 2026: $11,000");
    expect(await panel("Deals won by month")).toHaveTextContent("December 2026: 11");

    const recent = await panel("Recent activity");
    expect(within(recent).getByRole("link", { name: "Fleet renewal" })).toHaveAttribute(
      "href",
      "/deals/1",
    );
  });

  it("groups the follow-ups and marks one done", async () => {
    const gateways = shown({
      followUps: {
        overdue: [
          activity({ id: 7, description: "Send revised terms.", followUpDate: "2026-06-09" }),
        ],
        today: [],
        upcoming: [
          activity({ id: 8, description: "Share a case study.", followUpDate: "2026-06-30" }),
        ],
      },
    });

    const followUps = await panel("Follow-ups");
    expect(
      within(followUps)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Overdue", "Upcoming"]);
    const overdue = within(followUps).getByRole("list", { name: "Overdue" });
    expect(overdue).toHaveTextContent("Jun 9Send revised terms.Fleet renewal");

    await userEvent.click(
      within(overdue).getByRole("button", { name: "Mark done: Send revised terms." }),
    );

    expect(gateways.activities.completeFollowUp).toHaveBeenCalledWith(7);
    expect(await screen.findByText("Follow-up marked done.")).toBeInTheDocument();
  });

  it("says so when there is nothing to show", async () => {
    shown({
      funnel: dashboard().funnel.map((step) => ({ ...step, count: 0, fromPrevious: null })),
      followUps: { overdue: [], today: [], upcoming: [] },
      recentActivity: [],
    });

    expect(await panel("Sales funnel")).toHaveTextContent("No deals yet.");
    expect(await panel("Follow-ups")).toHaveTextContent("No follow-ups waiting.");
    expect(await panel("Recent activity")).toHaveTextContent("No activity yet.");
  });
});
