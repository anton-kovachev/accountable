"use client";

import { useQuery } from "@tanstack/react-query";

import { useGateways } from "./gateway-context";

export function usePipeline() {
  const { deals } = useGateways();
  return useQuery({ queryKey: ["pipeline"], queryFn: () => deals.pipeline() });
}
