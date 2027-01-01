"use client";

import Link from "next/link";
import { useState } from "react";

import { useDeals } from "@/application/use-deals";
import type { Deal } from "@/domain/deal";
import { STAGE_LABELS, STAGES } from "@/domain/stage";

import { formatDate, formatMoney, formatPercent } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { DataTable, type Column } from "../shared/data-table";
import { IncludeSwitch } from "../shared/include-switch";
import { SearchInput } from "../shared/search-input";
import { CancelDialog } from "./cancel-dialog";
import { DealForm } from "./deal-form";
import { LateMarker } from "./late-marker";
import { MoveToMenu } from "./move-to-menu";
import { RestoreDealButton } from "./restore-dialog";

const closeDate = (deal: Deal) => deal.actualCloseDate ?? deal.expectedCloseDate;

const COLUMNS: Column<Deal>[] = [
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
        {deal.isLate && <LateMarker />}
      </>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    value: (deal) => deal.organizationName,
    cell: (deal) => (
      <Link className="record" href={`/organizations/${deal.organizationId}`}>
        {deal.organizationName}
      </Link>
    ),
  },
  { id: "contact", header: "Main contact", value: (deal) => deal.mainContactName },
  {
    id: "stage",
    header: "Stage",
    // Sorted in pipeline order, not by name.
    value: (deal) => STAGES.indexOf(deal.stage),
    cell: (deal) => STAGE_LABELS[deal.stage],
  },
  {
    id: "forecast",
    header: "Forecast value",
    value: (deal) => deal.forecastValueCents,
    cell: (deal) => formatMoney(deal.forecastValueCents),
    numeric: true,
  },
  {
    id: "probability",
    header: "Probability",
    value: (deal) => deal.probability,
    cell: (deal) => formatPercent(deal.probability),
    numeric: true,
  },
  {
    id: "close",
    header: "Close date",
    value: closeDate,
    cell: (deal) => formatDate(closeDate(deal)),
    numeric: true,
  },
];

export function DealList() {
  const [search, setSearch] = useState("");
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const [editing, setEditing] = useState<Deal | "new" | null>(null);
  const [cancelling, setCancelling] = useState<Deal | null>(null);
  const deals = useDeals({ search, includeCancelled });

  const actions = (deal: Deal) =>
    deal.cancelledAt ? (
      <RestoreDealButton deal={deal} />
    ) : (
      <>
        <MoveToMenu deal={deal} />
        <button
          type="button"
          className="button"
          aria-label={`Edit ${deal.saleName}`}
          onClick={() => setEditing(deal)}
        >
          Edit
        </button>
        <button
          type="button"
          className="button"
          aria-label={`Cancel deal ${deal.saleName}`}
          onClick={() => setCancelling(deal)}
        >
          Cancel deal
        </button>
      </>
    );

  return (
    <>
      <div className="page-head">
        <h1>Deals</h1>
        <button type="button" className="button primary" onClick={() => setEditing("new")}>
          Add deal
        </button>
      </div>
      <section className="panel">
        <h2 className="visually-hidden">Deal list</h2>
        <div className="toolbar">
          <SearchInput label="Search deals" value={search} onChange={setSearch} />
          <IncludeSwitch
            label="Include cancelled"
            checked={includeCancelled}
            onChange={setIncludeCancelled}
          />
        </div>
        <DataTable
          label="Deals"
          columns={COLUMNS}
          rows={deals.data}
          rowKey={(deal) => deal.id}
          actions={actions}
          error={deals.error}
          onRetry={() => deals.refetch()}
          emptyMessage={search ? "No deals match." : "No deals yet."}
        />
      </section>
      {editing && (
        <Modal
          title={editing === "new" ? "Add deal" : `Edit ${editing.saleName}`}
          onClose={() => setEditing(null)}
        >
          <DealForm
            deal={editing === "new" ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        </Modal>
      )}
      {cancelling && <CancelDialog deal={cancelling} onClose={() => setCancelling(null)} />}
    </>
  );
}
