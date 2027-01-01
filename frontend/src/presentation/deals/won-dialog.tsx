"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { useMoveDeal } from "@/application/use-deals";
import { wonSchema } from "@/application/validation/deal";
import type { Deal } from "@/domain/deal";
import { centsToDollars } from "@/domain/money";

import { localDay } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { useToast } from "../shared/toaster";

/** Closes a deal as Won. Cancelling sends nothing. */
export function WonDialog({
  deal,
  beforeDealId,
  onClose,
}: {
  deal: Deal;
  /** Where the card was dropped in the Won column. */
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
  } = useForm<z.input<typeof wonSchema>, unknown, z.output<typeof wonSchema>>({
    resolver: zodResolver(wonSchema),
    defaultValues: {
      actualValueCents: centsToDollars(deal.forecastValueCents),
      actualCloseDate: localDay(),
    },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    const change = () =>
      move.mutateAsync({ id: deal.id, move: { stage: "won", beforeDealId, ...values } });
    if (await save(change)) {
      notify(`${deal.saleName} closed as Won.`);
      onClose();
    }
  });

  return (
    <Modal title={`Close ${deal.saleName} as Won`} onClose={onClose}>
      <form className="form" noValidate onSubmit={submit}>
        <TextField
          label="Actual value ($)"
          inputMode="decimal"
          error={errors.actualValueCents?.message}
          {...register("actualValueCents")}
        />
        <TextField
          label="Close date"
          type="date"
          error={errors.actualCloseDate?.message}
          {...register("actualCloseDate")}
        />
        <FormActions
          saveLabel="Close as Won"
          busy={isSubmitting}
          failure={failure}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
