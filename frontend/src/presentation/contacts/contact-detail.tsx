"use client";

import Link from "next/link";
import { useState } from "react";

import { errorMessage } from "@/application/errors";
import { useContact, useRestoreContact, useRetireContact } from "@/application/use-contacts";
import { CONTACT_STATUS_LABELS, fullName } from "@/domain/contact";

import { Timeline } from "../activities/timeline";
import { LinkedDeals } from "../deals/linked-deals";
import { Modal } from "../shared/confirm-dialog";
import { IncludeSwitch } from "../shared/include-switch";
import { RetireDialog } from "../shared/retire-dialog";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";
import { ContactForm } from "./contact-form";
import { RETIRE_CONTACT_EFFECT } from "./contact-list";

export function ContactDetail({ id }: { id: number }) {
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const [editing, setEditing] = useState(false);
  const [retiring, setRetiring] = useState(false);
  const query = useContact(id, { includeCancelled });
  const retire = useRetireContact();
  const restore = useRestoreContact();
  const notify = useToast();

  // A failed reload keeps the page, so that an open dialog keeps what was typed.
  const failure = query.error ? (
    <ErrorState error={query.error} onRetry={() => query.refetch()} />
  ) : null;
  const contact = query.data;
  if (!contact) return failure ?? <Loading />;
  const name = fullName(contact);

  return (
    <>
      {failure}
      <p className="back">
        <Link href="/contacts">All contacts</Link>
      </p>
      <div className="page-head">
        <h1>{name}</h1>
        {contact.retiredAt ? (
          <>
            <span className="tag">Retired</span>
            <button
              type="button"
              className="button"
              onClick={() =>
                restore.mutate(id, {
                  onSuccess: () => notify(`${name} restored.`),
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
            <div>
              <dt>Organization</dt>
              <dd>
                <Link className="record" href={`/organizations/${contact.organizationId}`}>
                  {contact.organizationName}
                </Link>
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{contact.email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{contact.phone || <span className="muted">Not recorded</span>}</dd>
            </div>
            <div>
              <dt>Occupation</dt>
              <dd>{contact.occupation || <span className="muted">Not recorded</span>}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{CONTACT_STATUS_LABELS[contact.status]}</dd>
            </div>
          </dl>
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
          <LinkedDeals deals={contact.deals} />
        </section>
        <Timeline recordType="contact" recordId={id} canAdd={!contact.retiredAt} />
      </div>
      {editing && (
        <Modal title={`Edit ${name}`} onClose={() => setEditing(false)}>
          <ContactForm contact={contact} onDone={() => setEditing(false)} />
        </Modal>
      )}
      {retiring && (
        <RetireDialog
          name={name}
          effect={RETIRE_CONTACT_EFFECT}
          retire={() => retire.mutateAsync(id)}
          onClose={() => setRetiring(false)}
        />
      )}
    </>
  );
}
