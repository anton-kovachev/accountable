"use client";

import Link from "next/link";
import { useState } from "react";

import { errorMessage } from "@/application/errors";
import {
  useOrganizations,
  useRestoreOrganization,
  useRetireOrganization,
} from "@/application/use-organizations";
import type { Organization } from "@/domain/organization";

import { formatCount, formatMoney } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { DataTable, type Column } from "../shared/data-table";
import { IncludeSwitch } from "../shared/include-switch";
import { RetireDialog } from "../shared/retire-dialog";
import { SearchInput } from "../shared/search-input";
import { useToast } from "../shared/toaster";
import { OrganizationForm } from "./organization-form";

export const RETIRE_ORGANIZATION_EFFECT =
  "Its contacts and closed deals stay. No new contacts or deals can be added to it. " +
  "Its activities are locked, and its follow-ups are hidden from the dashboard.";

const COLUMNS: Column<Organization>[] = [
  {
    id: "name",
    header: "Name",
    value: (organization) => organization.name,
    cell: (organization) => (
      <>
        <Link className="record" href={`/organizations/${organization.id}`}>
          {organization.name}
        </Link>
        {organization.retiredAt && <span className="tag">Retired</span>}
      </>
    ),
  },
  { id: "industry", header: "Industry", value: (organization) => organization.industry },
  { id: "businessType", header: "Business type", value: (o) => o.businessType },
  {
    id: "revenue",
    header: "Average revenue",
    value: (organization) => organization.averageRevenue5yCents,
    cell: (organization) => formatMoney(organization.averageRevenue5yCents),
    numeric: true,
  },
  {
    id: "employees",
    header: "Employees",
    value: (organization) => organization.averageEmployeeCount5y,
    cell: (organization) => formatCount(organization.averageEmployeeCount5y),
    numeric: true,
  },
];

export function OrganizationList() {
  const [search, setSearch] = useState("");
  const [includeRetired, setIncludeRetired] = useState(false);
  const [editing, setEditing] = useState<Organization | "new" | null>(null);
  const [retiring, setRetiring] = useState<Organization | null>(null);
  const organizations = useOrganizations({ search, includeRetired });
  const retire = useRetireOrganization();
  const restore = useRestoreOrganization();
  const notify = useToast();

  const actions = (organization: Organization) =>
    organization.retiredAt ? (
      <button
        type="button"
        className="button"
        aria-label={`Restore ${organization.name}`}
        onClick={() =>
          restore.mutate(organization.id, {
            onSuccess: () => notify(`${organization.name} restored.`),
            onError: (error) => notify(errorMessage(error), "failed"),
          })
        }
      >
        Restore
      </button>
    ) : (
      <>
        <button
          type="button"
          className="button"
          aria-label={`Edit ${organization.name}`}
          onClick={() => setEditing(organization)}
        >
          Edit
        </button>
        <button
          type="button"
          className="button"
          aria-label={`Retire ${organization.name}`}
          onClick={() => setRetiring(organization)}
        >
          Retire
        </button>
      </>
    );

  return (
    <>
      <div className="page-head">
        <h1>Organizations</h1>
        <button type="button" className="button primary" onClick={() => setEditing("new")}>
          Add organization
        </button>
      </div>
      <section className="panel">
        <h2 className="visually-hidden">Organization list</h2>
        <div className="toolbar">
          <SearchInput label="Search organizations" value={search} onChange={setSearch} />
          <IncludeSwitch
            label="Include retired"
            checked={includeRetired}
            onChange={setIncludeRetired}
          />
        </div>
        <DataTable
          label="Organizations"
          columns={COLUMNS}
          rows={organizations.data}
          rowKey={(organization) => organization.id}
          actions={actions}
          error={organizations.error}
          onRetry={() => organizations.refetch()}
          emptyMessage={search ? "No organizations match your search." : "No organizations yet."}
        />
      </section>
      {editing && (
        <Modal
          title={editing === "new" ? "Add organization" : `Edit ${editing.name}`}
          onClose={() => setEditing(null)}
        >
          <OrganizationForm
            organization={editing === "new" ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        </Modal>
      )}
      {retiring && (
        <RetireDialog
          name={retiring.name}
          effect={RETIRE_ORGANIZATION_EFFECT}
          retire={() => retire.mutateAsync(retiring.id)}
          onClose={() => setRetiring(null)}
        />
      )}
    </>
  );
}
