"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { GatewayProvider } from "@/application/gateway-context";
import type { Gateways } from "@/application/ports";
import { activityGateway } from "@/infrastructure/gateways/activities";
import { contactGateway } from "@/infrastructure/gateways/contacts";
import { dashboardGateway } from "@/infrastructure/gateways/dashboard";
import { dealGateway } from "@/infrastructure/gateways/deals";
import { organizationGateway } from "@/infrastructure/gateways/organizations";
import { settingsGateway } from "@/infrastructure/gateways/settings";
import { ToasterProvider } from "@/presentation/shared/toaster";

const gateways: Gateways = {
  organizations: organizationGateway,
  contacts: contactGateway,
  deals: dealGateway,
  activities: activityGateway,
  dashboard: dashboardGateway,
  settings: settingsGateway,
};

/** Composition root: the only place that connects the infrastructure to the screens. */
export function Providers({ children }: { children: ReactNode }) {
  // The server is on this computer, so a failed request is shown at once, not retried.
  const [queries] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  return (
    <QueryClientProvider client={queries}>
      <GatewayProvider gateways={gateways}>
        <ToasterProvider>{children}</ToasterProvider>
      </GatewayProvider>
    </QueryClientProvider>
  );
}
