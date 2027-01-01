import Link from "next/link";

import type { DealSummary } from "@/domain/deal";
import { STAGE_LABELS } from "@/domain/stage";

import { formatDate, formatMoney } from "../format";
import { DataTable, type Column } from "../shared/data-table";

const COLUMNS: Column<DealSummary>[] = [
  {
    id: "saleName",
    header: "Sale",
    value: (deal) => deal.saleName,
    cell: (deal) => (
      <>
        <Link className="record" href={`/deals/${deal.id}`}>
          {deal.saleName}
        </Link>
        {deal.cancelledAt && <span className="tag">Cancelled</span>}
      </>
    ),
  },
  { id: "stage", header: "Stage", value: (deal) => STAGE_LABELS[deal.stage] },
  {
    id: "forecast",
    header: "Forecast value",
    value: (deal) => deal.forecastValueCents,
    cell: (deal) => formatMoney(deal.forecastValueCents),
    numeric: true,
  },
  {
    id: "close",
    header: "Close date",
    value: (deal) => deal.actualCloseDate ?? deal.expectedCloseDate,
    cell: (deal) => formatDate(deal.actualCloseDate ?? deal.expectedCloseDate),
    numeric: true,
  },
];

/** The deals shown on an organization's or contact's page. */
export function LinkedDeals({ deals }: { deals: DealSummary[] }) {
  return (
    <DataTable
      label="Deals"
      columns={COLUMNS}
      rows={deals}
      rowKey={(deal) => deal.id}
      emptyMessage="No deals yet."
    />
  );
}
