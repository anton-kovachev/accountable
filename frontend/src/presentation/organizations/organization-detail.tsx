"use client";

import Link from "next/link";
import { useState } from "react";

import { errorMessage } from "@/application/errors";
import {
  useOrganization,
  useRestoreOrganization,
  useRetireOrganization,
} from "@/application/use-organizations";
import { CONTACT_STATUS_LABELS, fullName, type Contact } from "@/domain/contact";

import { Timeline } from "../activities/timeline";
import { LinkedDeals } from "../deals/linked-deals";
import { formatCount, formatMoney } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { DataTable, type Column } from "../shared/data-table";
import { IncludeSwitch } from "../shared/include-switch";
import { RetireDialog } from "../shared/retire-dialog";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";
import { OrganizationForm } from "./organization-form";
import { RETIRE_ORGANIZATION_EFFECT } from "./organization-list";

const CONTACT_COLUMNS: Column<Contact>[] = [
  {
    id: "name",
    header: "Name",
    value: (contact) => fullName(contact),
    cell: (contact) => (
      <>
        <Link className="record" href={`/contacts/${contact.id}`}>
          {fullName(contact)}
        </Link>
        {contact.retiredAt && <span className="tag">Retired</span>}
      </>
    ),
  },
  { id: "email", header: "Email", value: (contact) => contact.email },
  { id: "status", header: "Status", value: (contact) => CONTACT_STATUS_LABELS[contact.status] },
];

export function OrganizationDetail({ id }: { id: number }) {
  const [includeRetired, setIncludeRetired] = useState(false);
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const [editing, setEditing] = useState(false);
  const [retiring, setRetiring] = useState(false);
  const query = useOrganization(id, { includeRetired, includeCancelled });
  const retire = useRetireOrganization();
  const restore = useRestoreOrganization();
  const notify = useToast();

  // A failed reload keeps the page, so that an open dialog keeps what was typed.
  const failure = query.error ? (
    <ErrorState error={query.error} onRetry={() => query.refetch()} />
  ) : null;
  const organization = query.data;
  if (!organization) return failure ?? <Loading />;

  const revenue = formatMoney(organization.averageRevenue5yCents);
  const fields = [
    ["Industry", organization.industry],
    ["Business type", organization.businessType],
    ["Address", organization.address],
    ["Website", organization.website],
    ["Average revenue, last 5 years", revenue],
    ["Average employees, last 5 years", formatCount(organization.averageEmployeeCount5y)],
    ["Notes", organization.notes],
  ] as const;

  return (
    <>
      {failure}
      <p className="back">
        <Link href="/organizations">All organizations</Link>
      </p>
      <div className="page-head">
        <h1>{organization.name}</h1>
        {organization.retiredAt ? (
          <>
            <span className="tag">Retired</span>
            <button
              type="button"
              className="button"
              onClick={() =>
                restore.mutate(id, {
                  onSuccess: () => notify(`${organization.name} restored.`),
                  onError: (error) => notify(errorMessage(error), "failed"),
                })
              }
            >
              Restore
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button type="button" className="button" onClick={() => setRetiring(true)}>
              Retire
            </button>
          </>
        )}
      </div>
      <div className="stack">
        <section className="panel" aria-label="Details">
          <dl className="fields">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || <span className="muted">Not recorded</span>}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Contacts</h2>
            <IncludeSwitch
              label="Include retired"
              checked={includeRetired}
              onChange={setIncludeRetired}
            />
          </div>
          <DataTable
            label="Contacts"
            columns={CONTACT_COLUMNS}
            rows={organization.contacts}
            rowKey={(contact) => contact.id}
            emptyMessage="No contacts yet."
          />
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Deals</h2>
            <IncludeSwitch
              label="Include cancelled"
              checked={includeCancelled}
              onChange={setIncludeCancelled}
            />
          </div>
          <LinkedDeals deals={organization.deals} />
        </section>
        <Timeline recordType="organization" recordId={id} canAdd={!organization.retiredAt} />
      </div>
      {editing && (
        <Modal title={`Edit ${organization.name}`} onClose={() => setEditing(false)}>
          <OrganizationForm organization={organization} onDone={() => setEditing(false)} />
        </Modal>
      )}
      {retiring && (
        <RetireDialog
          name={organization.name}
          effect={RETIRE_ORGANIZATION_EFFECT}
          retire={() => retire.mutateAsync(id)}
          onClose={() => setRetiring(false)}
        />
      )}
    </>
  );
}
