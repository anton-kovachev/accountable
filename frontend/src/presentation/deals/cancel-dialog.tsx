"use client";

import { useState } from "react";

import { errorMessage } from "@/application/errors";
import { useCancelDeal } from "@/application/use-deals";
import type { Deal } from "@/domain/deal";

import { ConfirmDialog } from "../shared/confirm-dialog";
import { useToast } from "../shared/toaster";

/** Explains what cancelling a deal does before going ahead. */
export function CancelDialog({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const cancel = useCancelDeal();
  const notify = useToast();
  const [failure, setFailure] = useState<string | null>(null);

  async function confirm() {
    setFailure(null);
    try {
      await cancel.mutateAsync(deal.id);
      notify(`${deal.saleName} cancelled.`);
      onClose();
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return (
    <ConfirmDialog
      title={`Cancel ${deal.saleName}?`}
      confirmLabel="Cancel deal"
      keepLabel="Keep deal"
      busy={cancel.isPending}
      onConfirm={confirm}
      onClose={onClose}
    >
      <p>
        It leaves the board, totals, and dashboard, including won revenue if it was Won. Its
        activities are locked, and its follow-ups are hidden from the dashboard.
      </p>
      {failure && (
        <p className="form-error" role="alert">
          {failure}
        </p>
      )}
    </ConfirmDialog>
  );
}
