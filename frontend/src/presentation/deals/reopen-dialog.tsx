"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { useReopenDeal } from "@/application/use-deals";
import { reopenSchema } from "@/application/validation/deal";
import type { Deal } from "@/domain/deal";
import { OPEN_STAGES, STAGE_LABELS } from "@/domain/stage";

import { localDay } from "../format";
import { Modal } from "../shared/confirm-dialog";
import { SelectField, TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { useToast } from "../shared/toaster";

type ReopenText = z.input<ReturnType<typeof reopenSchema>>;
type ReopenValues = z.output<ReturnType<typeof reopenSchema>>;

/** Puts a closed deal back into an open stage with a new expected close date. */
export function ReopenDialog({
  deal,
  initialStage = "new",
  beforeDealId,
  onClose,
}: {
  deal: Deal;
  initialStage?: ReopenText["stage"];
  /** Where the card was dropped. */
  beforeDealId?: number | null;
  onClose: () => void;
}) {
  const reopen = useReopenDeal();
  const notify = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReopenText, unknown, ReopenValues>({
    resolver: zodResolver(reopenSchema(localDay())),
    defaultValues: { stage: initialStage, expectedCloseDate: "" },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    const change = () =>
      reopen.mutateAsync({ id: deal.id, reopen: { ...values, beforeDealId } });
    if (await save(change)) {
      notify(`${deal.saleName} reopened in ${STAGE_LABELS[values.stage]}.`);
      onClose();
    }
  });

  return (
    <Modal title={`Reopen ${deal.saleName}`} onClose={onClose}>
      <form className="form" noValidate onSubmit={submit}>
        <p className="wide">
          The actual close date and value are cleared, and the stage&apos;s usual probability
          applies.
        </p>
        <SelectField label="Stage" error={errors.stage?.message} {...register("stage")}>
          {OPEN_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="New expected close date"
          type="date"
          min={localDay()}
          error={errors.expectedCloseDate?.message}
          {...register("expectedCloseDate")}
        />
        <FormActions
          saveLabel="Reopen deal"
          busy={isSubmitting}
          failure={failure}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
