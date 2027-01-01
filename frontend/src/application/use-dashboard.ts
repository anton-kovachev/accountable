"use client";

import { useQuery } from "@tanstack/react-query";

import { useGateways } from "./gateway-context";

export function useDashboard() {
  const { dashboard } = useGateways();
  return useQuery({ queryKey: ["dashboard"], queryFn: () => dashboard.get() });
}
