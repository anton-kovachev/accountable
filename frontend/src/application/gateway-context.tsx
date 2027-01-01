"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Gateways } from "./ports";

const GatewayContext = createContext<Gateways | null>(null);

export function GatewayProvider({
  gateways,
  children,
}: {
  gateways: Gateways;
  children: ReactNode;
}) {
  return <GatewayContext.Provider value={gateways}>{children}</GatewayContext.Provider>;
}

export function useGateways(): Gateways {
  const gateways = useContext(GatewayContext);
  if (!gateways) throw new Error("useGateways needs a GatewayProvider above it.");
  return gateways;
}
