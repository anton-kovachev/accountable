import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/application/errors";
import { formatDate, formatMoney } from "@/presentation/format";
import { DataTable, type Column } from "@/presentation/shared/data-table";

interface Sale {
  id: number;
  name: string;
  cents: number | null;
  day: string;
}

const SALES: Sale[] = [
  { id: 1, name: "beacon", cents: 100_000, day: "2026-10-02" },
  { id: 2, name: "Cedar", cents: 9_500, day: "2025-12-31" },
  { id: 3, name: "Alder", cents: null, day: "2026-02-01" },
];

const COLUMNS: Column<Sale>[] = [
  { id: "name", header: "Sale", value: (sale) => sale.name },
  {
    id: "value",
    header: "Value",
    value: (sale) => sale.cents,
    cell: (sale) => formatMoney(sale.cents),
    numeric: true,
  },
  { id: "day", header: "Close date", value: (s) => s.day, cell: (s) => formatDate(s.day) },
];

function table(props: Partial<Parameters<typeof DataTable<Sale>>[0]> = {}) {
  return render(
    <DataTable
      label="Sales"
      columns={COLUMNS}
      rows={SALES}
      rowKey={(sale) => sale.id}
      emptyMessage="No sales yet."
      {...props}
    />,
  );
}

function names() {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]!.textContent);
}

const heading = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

describe("FE-02: table", () => {
  it("sorts text by its heading, ignoring capitals, and back again", async () => {
    const user = userEvent.setup();
    table();

    expect(names()).toEqual(["Alder", "beacon", "Cedar"]);
    await user.click(heading("Sale"));

    expect(names()).toEqual(["Cedar", "beacon", "Alder"]);
    expect(screen.getByRole("columnheader", { name: /^Sale/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("sorts money by amount, with missing amounts last either way", async () => {
    const user = userEvent.setup();
    table();

    await user.click(heading("Value"));
    expect(names()).toEqual(["Cedar", "beacon", "Alder"]);

    await user.click(heading("Value"));
    expect(names()).toEqual(["beacon", "Cedar", "Alder"]);
  });

  it("sorts dates by time", async () => {
    const user = userEvent.setup();
    table();

    await user.click(heading("Close date"));
    expect(names()).toEqual(["Cedar", "Alder", "beacon"]);

    await user.click(heading("Close date"));
    expect(names()).toEqual(["beacon", "Alder", "Cedar"]);
  });

  it("says when there is nothing to show", () => {
    table({ rows: [] });

    expect(screen.getByText("No sales yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows loading until the records arrive", () => {
    table({ rows: undefined });

    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("shows an error with a way to try again", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    table({ rows: undefined, error: new ApiError("The server cannot be reached.", 0), onRetry });

    expect(screen.getByRole("alert")).toHaveTextContent("The server cannot be reached.");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalled();
  });
});
