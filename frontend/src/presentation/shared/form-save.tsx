"use client";

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { useState } from "react";

import { ApiError, errorMessage } from "@/application/errors";

/**
 * Saves a form. A refusal from the server is shown beside the fields it names, and what
 * was typed stays in place.
 */
export function useFormSave<Text extends FieldValues>(setError: UseFormSetError<Text>) {
  const [failure, setFailure] = useState<string | null>(null);

  async function save(change: () => Promise<unknown>): Promise<boolean> {
    setFailure(null);
    try {
      await change();
      return true;
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fields)) {
          setError(field as Path<Text>, { message });
        }
      }
      setFailure(errorMessage(error));
      return false;
    }
  }

  return { failure, save };
}

export function FormActions({
  saveLabel,
  busy,
  failure,
  onCancel,
}: {
  saveLabel: string;
  busy: boolean;
  failure: string | null;
  onCancel: () => void;
}) {
  return (
    <>
      {failure && (
        <p className="form-error wide" role="alert">
          {failure}
        </p>
      )}
      <div className="dialog-actions wide">
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button primary" disabled={busy}>
          {saveLabel}
        </button>
      </div>
    </>
  );
}
