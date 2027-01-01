"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { useContacts } from "@/application/use-contacts";
import { useCreateDeal, useUpdateDeal } from "@/application/use-deals";
import { useOrganizations } from "@/application/use-organizations";
import { dealEditSchema, dealSchema, type DealFormText } from "@/application/validation/deal";
import { fullName, type Contact } from "@/domain/contact";
import type { Deal, DealValues, NewDeal } from "@/domain/deal";
import { centsToDollars } from "@/domain/money";
import type { Organization } from "@/domain/organization";
import { isOpenStage, STAGE_LABELS, STAGES, type Stage } from "@/domain/stage";

import { SelectField, TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { ErrorState, Loading } from "../shared/states";
import { useToast } from "../shared/toaster";

interface Choice {
  id: number;
  name: string;
}

interface DealFormProps {
  deal?: Deal;
  /** The stage a new deal starts in unless another is chosen. */
  initialStage?: Stage;
  onDone: () => void;
}

/** Adds a deal, or edits the one given. An edit does not change the stage. */
export function DealForm(props: DealFormProps) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const error = organizations.error ?? contacts.error;
  // A list can only show its chosen value once its choices are there. Once they are, a
  // failed reload must not take the form away.
  if (!organizations.data || !contacts.data) {
    return error ? (
      <ErrorState
        error={error}
        onRetry={() => {
          void organizations.refetch();
          void contacts.refetch();
        }}
      />
    ) : (
      <Loading />
    );
  }
  return <DealFields {...props} organizations={organizations.data} contacts={contacts.data} />;
}

/** The choices, keeping the deal's own one even if it has been retired since. */
function withCurrent(choices: Choice[], current: Choice | null): Choice[] {
  if (!current || choices.some((choice) => choice.id === current.id)) return choices;
  return [...choices, { id: current.id, name: `${current.name} (retired)` }];
}

function DealFields({
  deal,
  initialStage = "new",
  onDone,
  organizations,
  contacts,
}: DealFormProps & { organizations: Organization[]; contacts: Contact[] }) {
  const create = useCreateDeal();
  const update = useUpdateDeal(deal?.id ?? 0);
  const notify = useToast();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DealFormText, unknown, NewDeal>({
    resolver: zodResolver(deal ? dealEditSchema : dealSchema),
    defaultValues: {
      saleName: deal?.saleName ?? "",
      organizationId: deal ? String(deal.organizationId) : "",
      mainContactId: deal ? String(deal.mainContactId) : "",
      stage: deal?.stage ?? initialStage,
      forecastValueCents: deal ? centsToDollars(deal.forecastValueCents) : "",
      probability: deal ? String(deal.probability) : "",
      expectedCloseDate: deal?.expectedCloseDate ?? "",
      actualCloseDate: deal?.actualCloseDate ?? "",
      actualValueCents:
        deal && deal.actualValueCents !== null ? centsToDollars(deal.actualValueCents) : "",
    },
  });
  const { failure, save } = useFormSave(setError);
  const organizationId = Number(useWatch({ control, name: "organizationId" }));
  const stage = useWatch({ control, name: "stage" });
  const open = isOpenStage(stage);

  const organizationChoices = withCurrent(
    organizations,
    deal ? { id: deal.organizationId, name: deal.organizationName } : null,
  );
  const contactChoices = withCurrent(
    contacts
      .filter((contact) => contact.organizationId === organizationId)
      .map((contact) => ({ id: contact.id, name: fullName(contact) })),
    deal && deal.organizationId === organizationId
      ? { id: deal.mainContactId, name: deal.mainContactName }
      : null,
  );

  const submit = handleSubmit(async (values) => {
    const change = () => {
      if (!deal) return create.mutateAsync(values);
      const changes: DealValues & { stage?: Stage } = { ...values };
      delete changes.stage;
      return update.mutateAsync(changes);
    };
    if (await save(change)) {
      notify(deal ? "Deal saved." : "Deal added.");
      onDone();
    }
  });

  return (
    <form className="form" noValidate onSubmit={submit}>
      <TextField label="Sale name" error={errors.saleName?.message} {...register("saleName")} />
      <SelectField
        label="Organization"
        error={errors.organizationId?.message}
        {...register("organizationId", { onChange: () => setValue("mainContactId", "") })}
      >
        <option value="">Choose an organization</option>
        {organizationChoices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.name}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Main contact"
        error={errors.mainContactId?.message}
        {...register("mainContactId")}
      >
        <option value="">
          {organizationId ? "Choose a contact" : "Choose an organization first"}
        </option>
        {contactChoices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.name}
          </option>
        ))}
      </SelectField>
      {!deal && (
        <SelectField
          label="Stage"
          error={errors.stage?.message}
          {...register("stage", {
            // A closed stage fixes the probability, so anything typed is dropped.
            onChange: (event: { target: { value: Stage } }) => {
              if (!isOpenStage(event.target.value)) setValue("probability", "");
            },
          })}
        >
          {STAGES.map((value) => (
            <option key={value} value={value}>
              {STAGE_LABELS[value]}
            </option>
          ))}
        </SelectField>
      )}
      <TextField
        label="Forecast value ($)"
        inputMode="decimal"
        error={errors.forecastValueCents?.message}
        {...register("forecastValueCents")}
      />
      {open && (
        <TextField
          label="Probability (%)"
          inputMode="numeric"
          placeholder={deal ? undefined : "Usual for the stage"}
          error={errors.probability?.message}
          {...register("probability")}
        />
      )}
      <TextField
        label="Expected close date"
        type="date"
        error={errors.expectedCloseDate?.message}
        {...register("expectedCloseDate")}
      />
      {!open && (
        <TextField
          label="Actual close date"
          type="date"
          error={errors.actualCloseDate?.message}
          {...register("actualCloseDate")}
        />
      )}
      {stage === "won" && (
        <TextField
          label="Actual value ($)"
          inputMode="decimal"
          error={errors.actualValueCents?.message}
          {...register("actualValueCents")}
        />
      )}
      {deal && (
        <p className="wide muted">
          Stage: {STAGE_LABELS[deal.stage]}. It is changed with Move to or Reopen, not here.
        </p>
      )}
      <FormActions
        saveLabel={deal ? "Save" : "Add deal"}
        busy={isSubmitting}
        failure={failure}
        onCancel={onDone}
      />
    </form>
  );
}
