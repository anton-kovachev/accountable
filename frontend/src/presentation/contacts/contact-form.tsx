"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { useCreateContact, useUpdateContact } from "@/application/use-contacts";
import { useOrganizations } from "@/application/use-organizations";
import { contactSchema, newContactSchema, type ContactFormText } from "@/application/validation/contact";
import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
  type Contact,
  type NewContact,
} from "@/domain/contact";

import { SelectField, TextField } from "../shared/form-field";
import { FormActions, useFormSave } from "../shared/form-save";
import { useToast } from "../shared/toaster";

/** Adds a contact, or edits the one given. A contact's organization cannot be edited. */
export function ContactForm({ contact, onDone }: { contact?: Contact; onDone: () => void }) {
  const create = useCreateContact();
  const update = useUpdateContact(contact?.id ?? 0);
  const organizations = useOrganizations();
  const notify = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormText, unknown, NewContact>({
    // An edit has no organization to check or send, so its values are narrower than the
    // form's type. Only the create below, which uses the other schema, reads organizationId.
    resolver: zodResolver(contact ? contactSchema : newContactSchema) as unknown as Resolver<
      ContactFormText,
      unknown,
      NewContact
    >,
    defaultValues: {
      firstName: contact?.firstName ?? "",
      lastName: contact?.lastName ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      occupation: contact?.occupation ?? "",
      organizationId: "",
      status: contact?.status ?? "lead",
    },
  });
  const { failure, save } = useFormSave(setError);

  const submit = handleSubmit(async (values) => {
    const change = () => (contact ? update.mutateAsync(values) : create.mutateAsync(values));
    if (await save(change)) {
      notify(contact ? "Contact saved." : "Contact added.");
      onDone();
    }
  });

  return (
    <form className="form" noValidate onSubmit={submit}>
      <TextField label="First name" error={errors.firstName?.message} {...register("firstName")} />
      <TextField label="Last name" error={errors.lastName?.message} {...register("lastName")} />
      <TextField
        label="Email"
        type="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField label="Phone" type="tel" {...register("phone")} />
      <TextField label="Occupation" {...register("occupation")} />
      <SelectField label="Status" error={errors.status?.message} {...register("status")}>
        {CONTACT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {CONTACT_STATUS_LABELS[status]}
          </option>
        ))}
      </SelectField>
      {contact ? (
        <p className="field wide">
          <span>Organization: {contact.organizationName}</span>
          <span className="muted">
            This cannot be changed. If they move, retire this contact and add them again.
          </span>
        </p>
      ) : (
        <SelectField
          label="Organization"
          error={errors.organizationId?.message}
          {...register("organizationId")}
        >
          <option value="">Choose an organization</option>
          {organizations.data?.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </SelectField>
      )}
      <FormActions
        saveLabel={contact ? "Save" : "Add contact"}
        busy={isSubmitting}
        failure={failure}
        onCancel={onDone}
      />
    </form>
  );
}
