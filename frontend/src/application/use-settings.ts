"use client";

import { useQuery } from "@tanstack/react-query";

import type { Settings } from "@/domain/settings";

import { useGateways } from "./gateway-context";
import { useRecordMutation } from "./use-record-mutation";

export function useSettings() {
  const { settings } = useGateways();
  return useQuery({ queryKey: ["settings"], queryFn: () => settings.get() });
}

export function useSaveSettings() {
  const { settings } = useGateways();
  return useRecordMutation((values: Settings) => settings.update(values));
}
