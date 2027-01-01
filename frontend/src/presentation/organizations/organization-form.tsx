"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useSaveOrganization } from "@/application/use-organizations";
import { organizationSchema, type OrganizationFormText } from "@/application/validation/organization";
import { centsToDollars } from "@/domain/money";
import type { Organization, OrganizationValues } from "@/domain/organization";

import { TextAreaField, TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { useToast } from "../shared/toaster";

function textOf(organization?: Organization): OrganizationFormText {
  const revenue = organization?.averageRevenue5yCents;
  const employees = organization?.averageEmployeeCount5y;
  return {
    name: organization?.name ?? "",
    address: organization?.address ?? "",
    businessType: organization?.businessType ?? "",
    website: organization?.website ?? "",
    industry: organization?.industry ?? "",
    notes: organization?.notes ?? "",
    averageRevenue5yCents: revenue == null ? "" : centsToDollars(revenue),
    averageEmployeeCount5y: employees == null ? "" : String(employees),
  };
}

/** Adds an organization, or edits the one given. */
export function OrganizationForm({
  organization,
  onDone,
}: {
  organization?: Organization;
  onDone: () => void;
}) {
  const mutation = useSaveOrganization(organization?.id);
  const notify = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OrganizationFormText, unknown, OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: textOf(organization),
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    if (await save(() => mutation.mutateAsync(values))) {
      notify(organization ? "Organization saved." : "Organization added.");
      onDone();
    }
  });

  return (
    <form className="form" noValidate onSubmit={submit}>
      <TextField label="Name" error={errors.name?.message} {...register("name")} />
      <TextField label="Industry" {...register("industry")} />
      <TextField label="Business type" {...register("businessType")} />
      <TextField label="Website" {...register("website")} />
      <TextField label="Address" {...register("address")} />
      <TextField
        label="Average revenue, last 5 years ($)"
        inputMode="decimal"
        error={errors.averageRevenue5yCents?.message}
        {...register("averageRevenue5yCents")}
      />
      <TextField
        label="Average employees, last 5 years"
        inputMode="numeric"
        error={errors.averageEmployeeCount5y?.message}
        {...register("averageEmployeeCount5y")}
      />
      <TextAreaField label="Notes" {...register("notes")} />
      <FormActions
        saveLabel={organization ? "Save" : "Add organization"}
        busy={isSubmitting}
        failure={failure}
        onCancel={onDone}
      />
    </form>
  );
}
