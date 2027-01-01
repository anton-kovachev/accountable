"use client";

import Link from "next/link";
import { useState } from "react";

import { ApiError, errorMessage } from "@/application/errors";

import { ConfirmDialog, Modal } from "./confirm-dialog";
import { useToast } from "./toaster";

/**
 * Confirms retiring a record. If open deals stand in the way, it lists them instead.
 */
export function RetireDialog({
  name,
  effect,
  retire,
  onClose,
}: {
  name: string;
  /** What happens to the linked records. */
  effect: string;
  retire: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const notify = useToast();
  const blockers = failure instanceof ApiError ? failure.blockers : [];

  async function confirm() {
    setBusy(true);
    try {
      await retire();
      notify(`${name} retired.`);
      onClose();
    } catch (error) {
      setFailure(error);
      setBusy(false);
    }
  }

  if (blockers.length > 0) {
    return (
      <Modal title={`${name} cannot be retired`} onClose={onClose}>
        <p role="alert">{errorMessage(failure)}</p>
        <ul className="blockers">
          {blockers.map((deal) => (
            <li key={deal.id}>
              <Link href={`/deals/${deal.id}`}>{deal.name}</Link>
            </li>
          ))}
        </ul>
        <p className="muted">Close or cancel these deals first.</p>
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <ConfirmDialog
      title={`Retire ${name}?`}
      confirmLabel="Retire"
      busy={busy}
      onConfirm={confirm}
      onClose={onClose}
    >
      <p>{effect}</p>
      {failure !== null && (
        <p className="form-error" role="alert">
          {errorMessage(failure)}
        </p>
      )}
    </ConfirmDialog>
  );
}
