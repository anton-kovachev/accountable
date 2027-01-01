"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";

import { errorMessage } from "@/application/errors";
import { useContacts } from "@/application/use-contacts";
import { useRestoreDeal } from "@/application/use-deals";
import { useOrganizations } from "@/application/use-organizations";
import { fullName } from "@/domain/contact";
import type { Deal } from "@/domain/deal";
import { isOpenStage } from "@/domain/stage";

import { Modal } from "../shared/confirm-dialog";
import { SelectField } from "../shared/form-field";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";

/** Restores a cancelled deal, asking for a new main contact first when one is needed. */
export function RestoreDealButton({ deal }: { deal: Deal }) {
  const restore = useRestoreDeal();
  const notify = useToast();
  const [asking, setAsking] = useState(false);
  const needsContact = isOpenStage(deal.stage) && deal.mainContactRetired;

  function press() {
    if (needsContact) {
      setAsking(true);
      return;
    }
    restore.mutateAsync({ id: deal.id }).then(
      () => notify(`${deal.saleName} restored.`),
      (error: unknown) => notify(errorMessage(error), "failed"),
    );
  }

  return (
    <>
      <button
        type="button"
        className="button"
        aria-label={`Restore ${deal.saleName}`}
        disabled={restore.isPending}
        onClick={press}
      >
        Restore
      </button>
      {asking && <RestoreDialog deal={deal} onClose={() => setAsking(false)} />}
    </>
  );
}

function RestoreDialog({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const restore = useRestoreDeal();
  const notify = useToast();
  const [chosen, setChosen] = useState("");
  const [missing, setMissing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!chosen) {
      setMissing(true);
      return;
    }
    setFailure(null);
    try {
      await restore.mutateAsync({ id: deal.id, mainContactId: Number(chosen) });
      notify(`${deal.saleName} restored.`);
      onClose();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  const frame = (children: ReactNode) => (
    <Modal title={`Restore ${deal.saleName}`} onClose={onClose}>
      {children}
    </Modal>
  );
  const keep = (
    <button type="button" className="button" onClick={onClose}>
      Keep cancelled
    </button>
  );

  const error = organizations.error ?? contacts.error;
  if (!organizations.data || !contacts.data) {
    return frame(
      error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void organizations.refetch();
            void contacts.refetch();
          }}
        />
      ) : (
        <Loading />
      ),
    );
  }

  const active = organizations.data.some(({ id }) => id === deal.organizationId);
  const choices = contacts.data.filter(
    (contact) => contact.organizationId === deal.organizationId,
  );
  if (!active || choices.length === 0) {
    return frame(
      <>
        {active ? (
          <p>
            {deal.mainContactName} is retired, and {deal.organizationName} has no other active
            contact. Add one first, on the{" "}
            <Link className="record" href="/contacts">
              Contacts page
            </Link>
            .
          </p>
        ) : (
          <p>{deal.organizationName} is retired. Restore it first.</p>
        )}
        <div className="dialog-actions">{keep}</div>
      </>,
    );
  }

  return frame(
    <form noValidate onSubmit={submit}>
      <p>{deal.mainContactName} is retired. Choose who the deal is with now.</p>
      <SelectField
        label="New main contact"
        error={missing && !chosen ? "Choose a new main contact." : undefined}
        value={chosen}
        onChange={(event) => setChosen(event.target.value)}
      >
        <option value="">Choose a contact</option>
        {choices.map((contact) => (
          <option key={contact.id} value={contact.id}>
            {fullName(contact)}
          </option>
        ))}
      </SelectField>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
      <div className="dialog-actions">
        {keep}
        <button type="submit" className="button primary" disabled={restore.isPending}>
          Restore deal
        </button>
      </div>
    </form>,
  );
}
