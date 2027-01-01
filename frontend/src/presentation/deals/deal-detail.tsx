"use client";

import Link from "next/link";
import { useState } from "react";

import { useDeal } from "@/application/use-deals";
import { isOpenStage, STAGE_LABELS } from "@/domain/stage";

import { Timeline } from "../activities/timeline";
import { formatDate, formatMoney, formatPercent } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { ErrorState, Loading } from "../shared/states";
import { CancelDialog } from "./cancel-dialog";
import { DealForm } from "./deal-form";
import { LateMarker } from "./late-marker";
import { MoveToMenu } from "./move-to-menu";
import { RestoreDealButton } from "./restore-dialog";
import { StageHistory } from "./stage-history";

export function DealDetail({ id }: { id: number }) {
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const query = useDeal(id);

  // A failed reload keeps the page, so that an open dialog keeps what was typed.
  const failure = query.error ? (
    <ErrorState error={query.error} onRetry={() => query.refetch()} />
  ) : null;
  const deal = query.data;
  if (!deal) return failure ?? <Loading />;
  const open = isOpenStage(deal.stage);

  return (
    <>
      {failure}
      <p className="back">
        <Link href="/deals">All deals</Link>
      </p>
      <div className="page-head">
        <h1>{deal.saleName}</h1>
        {deal.isLate && <LateMarker />}
        {deal.cancelledAt ? (
          <>
            <span className="tag">Cancelled</span>
            <RestoreDealButton deal={deal} />
          </>
        ) : (
          <>
            <MoveToMenu deal={deal} />
            <button type="button" className="button" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button type="button" className="button" onClick={() => setCancelling(true)}>
              Cancel deal
            </button>
          </>
        )}
      </div>
      <div className="stack">
        <section className="panel" aria-label="Details">
          <dl className="fields">
            <div>
              <dt>Organization</dt>
              <dd>
                <Link className="record" href={`/organizations/${deal.organizationId}`}>
                  {deal.organizationName}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Main contact</dt>
              <dd>
                <Link className="record" href={`/contacts/${deal.mainContactId}`}>
                  {deal.mainContactName}
                </Link>
                {deal.mainContactRetired && <span className="tag">Retired</span>}
              </dd>
            </div>
            <div>
              <dt>Stage</dt>
              <dd>{STAGE_LABELS[deal.stage]}</dd>
            </div>
            <div>
              <dt>Forecast value</dt>
              <dd className="num">{formatMoney(deal.forecastValueCents)}</dd>
            </div>
            <div>
              <dt>Probability</dt>
              <dd className="num">{formatPercent(deal.probability)}</dd>
            </div>
            {deal.actualCloseDate ? (
              <div>
                <dt>Actual close date</dt>
                <dd className="num">{formatDate(deal.actualCloseDate)}</dd>
              </div>
            ) : (
              <div>
                <dt>Expected close date</dt>
                <dd className="num">{formatDate(deal.expectedCloseDate)}</dd>
              </div>
            )}
            {deal.actualValueCents !== null && (
              <div>
                <dt>Actual value</dt>
                <dd className="num">{formatMoney(deal.actualValueCents)}</dd>
              </div>
            )}
            <div>
              <dt>{open ? "Late" : "Can be reopened"}</dt>
              <dd>{(open ? deal.isLate : deal.canReopen) ? "Yes" : "No"}</dd>
            </div>
          </dl>
        </section>
        <section className="panel" aria-label="Stage history">
          <h2>Stage history</h2>
          <StageHistory history={deal.stageHistory} />
        </section>
        <Timeline recordType="deal" recordId={id} canAdd={open && !deal.cancelledAt} />
      </div>
      {editing && (
        <Modal title={`Edit ${deal.saleName}`} onClose={() => setEditing(false)}>
          <DealForm deal={deal} onDone={() => setEditing(false)} />
        </Modal>
      )}
      {cancelling && <CancelDialog deal={deal} onClose={() => setCancelling(false)} />}
    </>
  );
}
