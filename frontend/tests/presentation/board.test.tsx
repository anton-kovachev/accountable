import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/application/errors";
import { PipelineBoard } from "@/presentation/pipeline/pipeline-board";

import { deal, fakeGateways, pipeline, renderScreen } from "./render";

const open = deal({ id: 1, saleName: "Fleet renewal", isLate: true });
const small = deal({
  id: 2,
  saleName: "Desk refit",
  stage: "new",
  forecastValueCents: 250_050,
  probability: 10,
});
const won = deal({
  id: 3,
  saleName: "Cold store",
  stage: "won",
  probability: 100,
  forecastValueCents: 500_000,
  actualValueCents: 450_000,
  actualCloseDate: "2026-06-02",
});

async function board() {
  const gateways = fakeGateways();
  gateways.deals.pipeline.mockResolvedValue(pipeline([open, small, won]));
  renderScreen(<PipelineBoard />, gateways);
  await screen.findByRole("region", { name: "Proposal" });
  return gateways;
}

const column = (name: string) => within(screen.getByRole("region", { name }));

async function moveTo(stage: string) {
  await userEvent.click(screen.getByRole("button", { name: "Move Fleet renewal to" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: stage }));
}

describe("FE-07: the pipeline board", () => {
  it("renders the open totals, column totals, and cards", async () => {
    await board();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "2 open deals with a forecast value of $15,000.50 and expected revenue of $6,500.05.",
    );
    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]);
    expect(column("Proposal").getByText("Forecast").parentElement).toHaveTextContent("$12,500");
    expect(column("Proposal").getByText("Expected").parentElement).toHaveTextContent("$6,250");
    expect(column("Proposal").getByText("Late")).toBeInTheDocument();
    expect(column("Won").getAllByText("Actual")[0]?.parentElement).toHaveTextContent("$4,500");
    expect(column("Won").getByRole("group", { name: "Cold store" })).toHaveTextContent(
      "Closed Jun 2",
    );
    expect(column("New").queryByText("Actual")).not.toBeInTheDocument();
  });

  it("sends a Move to choice without a place, so the card goes to the top", async () => {
    const gateways = await board();

    await moveTo("Negotiation");

    expect(gateways.deals.move).toHaveBeenCalledWith(1, { stage: "negotiation" });
  });

  it("leaves a refused card where it was and says why", async () => {
    const gateways = await board();
    gateways.deals.move.mockRejectedValue(new ApiError("This deal is cancelled.", 409));

    await moveTo("Negotiation");

    expect(await screen.findByText("This deal is cancelled.")).toBeInTheDocument();
    expect(column("Proposal").getByRole("group", { name: "Fleet renewal" })).toBeInTheDocument();
  });

  it("starts a deal added in a column at that stage", async () => {
    await board();

    await userEvent.click(screen.getByRole("button", { name: "Add deal in Qualified" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Add deal" }));

    expect(await dialog.findByLabelText("Stage")).toHaveValue("qualified");
  });
});
