"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * A change to stored records. One change can show up on many screens (a contact on their
 * organization's page, say), so everything loaded is fetched again afterwards.
 */
export function useRecordMutation<Input, Result>(change: (input: Input) => Promise<Result>) {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSettled: () => queries.invalidateQueries(),
  });
}
