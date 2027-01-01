"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { useMoveDeal } from "@/application/use-deals";
import { lostSchema } from "@/application/validation/deal";
import type { Deal } from "@/domain/deal";

import { localDay } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { useToast } from "../shared/toaster";

/** Confirms closing a deal as Lost. Cancelling sends nothing. */
export function LostDialog({
  deal,
  beforeDealId,
  onClose,
}: {
  deal: Deal;
  /** Where the card was dropped in the Lost column. */
  beforeDealId?: number | null;
  onClose: () => void;
}) {
  const move = useMoveDeal();
  const notify = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof lostSchema>, unknown, z.output<typeof lostSchema>>({
    resolver: zodResolver(lostSchema),
    defaultValues: { actualCloseDate: localDay() },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    const change = () =>
      move.mutateAsync({ id: deal.id, move: { stage: "lost", beforeDealId, ...values } });
    if (await save(change)) {
      notify(`${deal.saleName} closed as Lost.`);
      onClose();
    }
  });

  return (
    <Modal title={`Close ${deal.saleName} as Lost?`} onClose={onClose}>
      <form className="form" noValidate onSubmit={submit}>
        <p className="wide">The sale did not happen. The deal&apos;s activities are locked.</p>
        <TextField
          label="Close date"
          type="date"
          error={errors.actualCloseDate?.message}
          {...register("actualCloseDate")}
        />
        <FormActions
          saveLabel="Close as Lost"
          busy={isSubmitting}
          failure={failure}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
