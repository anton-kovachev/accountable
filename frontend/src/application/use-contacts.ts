"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { ContactValues, NewContact } from "@/domain/contact";

import { useGateways } from "./gateway-context";
import type { ContactFilter, Include } from "./ports";
import { useRecordMutation } from "./use-record-mutation";

export function useContacts(filter: ContactFilter = {}) {
  const { contacts } = useGateways();
  return useQuery({
    queryKey: ["contacts", "list", filter],
    queryFn: () => contacts.list(filter),
    placeholderData: keepPreviousData,
  });
}

export function useContact(id: number, include: Include = {}) {
  const { contacts } = useGateways();
  return useQuery({
    queryKey: ["contacts", id, include],
    queryFn: () => contacts.get(id, include),
    placeholderData: keepPreviousData,
  });
}

export function useCreateContact() {
  const { contacts } = useGateways();
  return useRecordMutation((values: NewContact) => contacts.create(values));
}

export function useUpdateContact(id: number) {
  const { contacts } = useGateways();
  return useRecordMutation((values: ContactValues) => contacts.update(id, values));
}

export function useRetireContact() {
  const { contacts } = useGateways();
  return useRecordMutation((id: number) => contacts.retire(id));
}

export function useRestoreContact() {
  const { contacts } = useGateways();
  return useRecordMutation((id: number) => contacts.restore(id));
}
