"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useSaveSettings, useSettings } from "@/application/use-settings";
import { settingsSchema, type SettingsFormText } from "@/application/validation/settings";
import type { Settings } from "@/domain/settings";

import { TextField } from "../shared/form-field";
import { useFormSave } from "../shared/form-save";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";

export function SettingsForm() {
  const query = useSettings();
  if (query.error && !query.data) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }
  if (!query.data) return <Loading />;
  return <SettingsFields settings={query.data} />;
}

function SettingsFields({ settings }: { settings: Settings }) {
  const update = useSaveSettings();
  const notify = useToast();
  // The values typed in start from what was stored when the page opened.
  const [initial] = useState(settings);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormText, unknown, Settings>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      salespersonName: initial.salespersonName,
      closedDealRetentionDays: String(initial.closedDealRetentionDays),
      dealReopeningDays: String(initial.dealReopeningDays),
    },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    if (await save(() => update.mutateAsync(values))) notify("Settings saved.");
  });

  return (
    <form className="form narrow" noValidate onSubmit={submit}>
      <div className="wide">
        <TextField
          label="Your name"
          error={errors.salespersonName?.message}
          {...register("salespersonName")}
        />
      </div>
      <TextField
        label="Days closed deals stay on the board"
        inputMode="numeric"
        error={errors.closedDealRetentionDays?.message}
        {...register("closedDealRetentionDays")}
      />
      <TextField
        label="Days closed deals can be reopened"
        inputMode="numeric"
        error={errors.dealReopeningDays?.message}
        {...register("dealReopeningDays")}
      />
      {failure && (
        <p className="form-error wide" role="alert">
          {failure}
        </p>
      )}
      <div className="dialog-actions wide">
        <button type="submit" className="button primary" disabled={isSubmitting}>
          Save settings
        </button>
      </div>
    </form>
  );
}
