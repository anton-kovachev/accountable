"use client";

import Link from "next/link";
import { useState } from "react";

import { errorMessage } from "@/application/errors";
import { useContacts, useRestoreContact, useRetireContact } from "@/application/use-contacts";
import {
  CONTACT_STATUS_LABELS,
  fullName,
  type Contact,
  type ContactStatus,
} from "@/domain/contact";

import { Modal } from "../shared/confirm-dialog";
import { DataTable, type Column } from "../shared/data-table";
import { IncludeSwitch } from "../shared/include-switch";
import { RetireDialog } from "../shared/retire-dialog";
import { SearchInput } from "../shared/search-input";
import { useToast } from "../shared/toaster";
import { ContactForm } from "./contact-form";
import { StatusFilter } from "./status-filter";

export const RETIRE_CONTACT_EFFECT =
  "Their closed deals stay and still show their name. " +
  "Their activities are locked, and their follow-ups are hidden from the dashboard.";

const COLUMNS: Column<Contact>[] = [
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
  {
    id: "organization",
    header: "Organization",
    value: (contact) => contact.organizationName,
    cell: (contact) => (
      <Link className="record" href={`/organizations/${contact.organizationId}`}>
        {contact.organizationName}
      </Link>
    ),
  },
  { id: "email", header: "Email", value: (contact) => contact.email },
  { id: "phone", header: "Phone", value: (contact) => contact.phone },
  { id: "status", header: "Status", value: (contact) => CONTACT_STATUS_LABELS[contact.status] },
];

export function ContactList() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ContactStatus | undefined>(undefined);
  const [includeRetired, setIncludeRetired] = useState(false);
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [retiring, setRetiring] = useState<Contact | null>(null);
  const contacts = useContacts({ search, status, includeRetired });
  const retire = useRetireContact();
  const restore = useRestoreContact();
  const notify = useToast();

  const actions = (contact: Contact) =>
    contact.retiredAt ? (
      <button
        type="button"
        className="button"
        aria-label={`Restore ${fullName(contact)}`}
        onClick={() =>
          restore.mutate(contact.id, {
            onSuccess: () => notify(`${fullName(contact)} restored.`),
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
          aria-label={`Edit ${fullName(contact)}`}
          onClick={() => setEditing(contact)}
        >
          Edit
        </button>
        <button
          type="button"
          className="button"
          aria-label={`Retire ${fullName(contact)}`}
          onClick={() => setRetiring(contact)}
        >
          Retire
        </button>
      </>
    );

  return (
    <>
      <div className="page-head">
        <h1>Contacts</h1>
        <button type="button" className="button primary" onClick={() => setEditing("new")}>
          Add contact
        </button>
      </div>
      <section className="panel">
        <h2 className="visually-hidden">Contact list</h2>
        <div className="toolbar">
          <SearchInput label="Search contacts" value={search} onChange={setSearch} />
          <StatusFilter value={status} onChange={setStatus} />
          <IncludeSwitch
            label="Include retired"
            checked={includeRetired}
            onChange={setIncludeRetired}
          />
        </div>
        <DataTable
          label="Contacts"
          columns={COLUMNS}
          rows={contacts.data}
          rowKey={(contact) => contact.id}
          actions={actions}
          error={contacts.error}
          onRetry={() => contacts.refetch()}
          emptyMessage={search || status ? "No contacts match." : "No contacts yet."}
        />
      </section>
      {editing && (
        <Modal
          title={editing === "new" ? "Add contact" : `Edit ${fullName(editing)}`}
          onClose={() => setEditing(null)}
        >
          <ContactForm
            contact={editing === "new" ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        </Modal>
      )}
      {retiring && (
        <RetireDialog
          name={fullName(retiring)}
          effect={RETIRE_CONTACT_EFFECT}
          retire={() => retire.mutateAsync(retiring.id)}
          onClose={() => setRetiring(null)}
        />
      )}
    </>
  );
}
