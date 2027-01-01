"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useAddActivity, useUpdateActivity } from "@/application/use-activities";
import { useSettings } from "@/application/use-settings";
import { activitySchema, type ActivityFormText } from "@/application/validation/activity";
import {
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPES,
  type Activity,
  type ActivityValues,
  type RecordType,
} from "@/domain/activity";

import { localDateTime } from "../format";
import { SelectField, TextAreaField, TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";

interface ActivityFormProps {
  /** The activity to edit. A new one is linked to the record given. */
  activity?: Activity;
  recordType: RecordType;
  recordId: number;
  onDone: () => void;
}

export function ActivityForm(props: ActivityFormProps) {
  const settings = useSettings();
  if (props.activity) {
    return <ActivityFields {...props} salespersonName={props.activity.salespersonName} />;
  }
  // Only while there is no name yet: a failed reload must not take the form away.
  if (!settings.data) {
    return settings.error ? (
      <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
    ) : (
      <Loading />
    );
  }
  return <ActivityFields {...props} salespersonName={settings.data.salespersonName} />;
}

function ActivityFields({
  activity,
  recordType,
  recordId,
  salespersonName,
  onDone,
}: ActivityFormProps & { salespersonName: string }) {
  const add = useAddActivity();
  const update = useUpdateActivity();
  const notify = useToast();
  const [shownWhen] = useState(() =>
    localDateTime(activity ? new Date(activity.occurredAt) : new Date()),
  );
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormText, unknown, ActivityValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: activity?.type ?? "note",
      salespersonName,
      occurredAt: shownWhen,
      followUpDate: activity?.followUpDate ?? "",
      description: activity?.description ?? "",
    },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    // The box holds whole minutes, so an untouched time is left to the server.
    const changes = { ...values };
    if (getValues("occurredAt") === shownWhen) delete changes.occurredAt;
    const change = () =>
      activity
        ? update.mutateAsync({ id: activity.id, values: changes })
        : add.mutateAsync({ ...changes, [`${recordType}Id`]: recordId });
    if (await save(change)) {
      notify(activity ? "Activity saved." : "Activity added.");
      onDone();
    }
  });

  return (
    <form className="form" noValidate onSubmit={submit}>
      <SelectField label="Type" error={errors.type?.message} {...register("type")}>
        {ACTIVITY_TYPES.map((value) => (
          <option key={value} value={value}>
            {ACTIVITY_TYPE_LABELS[value]}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Date and time"
        type="datetime-local"
        error={errors.occurredAt?.message}
        {...register("occurredAt")}
      />
      <TextField
        label="Salesperson"
        error={errors.salespersonName?.message}
        {...register("salespersonName")}
      />
      <TextField
        label="Follow-up date (optional)"
        type="date"
        error={errors.followUpDate?.message}
        {...register("followUpDate")}
      />
      <TextAreaField
        label="Description"
        error={errors.description?.message}
        {...register("description")}
      />
      <FormActions
        saveLabel={activity ? "Save" : "Add activity"}
        busy={isSubmitting}
        failure={failure}
        onCancel={onDone}
      />
    </form>
  );
}
