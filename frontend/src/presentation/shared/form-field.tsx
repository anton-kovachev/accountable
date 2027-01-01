import type { ComponentProps, ReactNode } from "react";
import { useId } from "react";

interface FieldProps {
  label: string;
  error?: string;
}

interface ControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

/** A labelled control with its error message beside it. */
function Field({
  label,
  error,
  wide,
  children,
}: FieldProps & { wide?: boolean; children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={wide ? "field wide" : "field"}>
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, error, ...input }: FieldProps & ComponentProps<"input">) {
  return (
    <Field label={label} error={error}>
      {(control) => <input type="text" {...input} {...control} />}
    </Field>
  );
}

export function TextAreaField({ label, error, ...area }: FieldProps & ComponentProps<"textarea">) {
  return (
    <Field label={label} error={error} wide>
      {(control) => <textarea rows={3} {...area} {...control} />}
    </Field>
  );
}

export function SelectField({ label, error, ...select }: FieldProps & ComponentProps<"select">) {
  return (
    <Field label={label} error={error}>
      {(control) => <select {...select} {...control} />}
    </Field>
  );
}
