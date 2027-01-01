"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { OrganizationValues } from "@/domain/organization";

import { useGateways } from "./gateway-context";
import type { Include, OrganizationFilter } from "./ports";
import { useRecordMutation } from "./use-record-mutation";

export function useOrganizations(filter: OrganizationFilter = {}) {
  const { organizations } = useGateways();
  return useQuery({
    queryKey: ["organizations", "list", filter],
    queryFn: () => organizations.list(filter),
    placeholderData: keepPreviousData,
  });
}

export function useOrganization(id: number, include: Include = {}) {
  const { organizations } = useGateways();
  return useQuery({
    queryKey: ["organizations", id, include],
    queryFn: () => organizations.get(id, include),
    placeholderData: keepPreviousData,
  });
}

/** Creates an organization, or updates the one with the given id. */
export function useSaveOrganization(id?: number) {
  const { organizations } = useGateways();
  return useRecordMutation((values: OrganizationValues) =>
    id === undefined ? organizations.create(values) : organizations.update(id, values),
  );
}

export function useRetireOrganization() {
  const { organizations } = useGateways();
  return useRecordMutation((id: number) => organizations.retire(id));
}

export function useRestoreOrganization() {
  const { organizations } = useGateways();
  return useRecordMutation((id: number) => organizations.restore(id));
}
