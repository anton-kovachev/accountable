import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { vi, type Mocked } from "vitest";

import { GatewayProvider } from "@/application/gateway-context";
import type {
  ActivityGateway,
  ContactGateway,
  DashboardGateway,
  DealGateway,
  Gateways,
  OrganizationGateway,
  SettingsGateway,
} from "@/application/ports";
import type { Activity } from "@/domain/activity";
import type { Contact } from "@/domain/contact";
import type { Dashboard } from "@/domain/dashboard";
import type { Deal } from "@/domain/deal";
import type { Organization } from "@/domain/organization";
import type { Pipeline } from "@/domain/pipeline";
import { isOpenStage, STAGES } from "@/domain/stage";
import { ToasterProvider } from "@/presentation/shared/toaster";

export const organization = (changes: Partial<Organization> = {}): Organization => ({
  id: 1,
  name: "Northwind Traders",
  address: null,
  businessType: null,
  website: null,
  industry: null,
  notes: null,
  averageRevenue5yCents: null,
  averageEmployeeCount5y: null,
  retiredAt: null,
  ...changes,
});

export const contact = (changes: Partial<Contact> = {}): Contact => ({
  id: 1,
  firstName: "Zelda",
  lastName: "Quorn",
  email: "zelda@northwind.example",
  phone: null,
  occupation: null,
  status: "lead",
  organizationId: 1,
  organizationName: "Northwind Traders",
  retiredAt: null,
  ...changes,
});

export const deal = (changes: Partial<Deal> = {}): Deal => ({  id: 1,
  saleName: "Fleet renewal",
  organizationId: 1,
  organizationName: "Northwind Traders",
  mainContactId: 1,
  mainContactName: "Zelda Quorn",
  mainContactRetired: false,
  stage: "proposal",
  forecastValueCents: 1_250_000,
  probability: 50,
  expectedCloseDate: "2026-09-30",
  actualCloseDate: null,
  actualValueCents: null,
  cancelledAt: null,
  isLate: false,
  canReopen: false,
  pipelinePosition: 0,
  createdAt: "2026-06-01T09:00:00Z",
  updatedAt: "2026-06-01T09:00:00Z",
  ...changes,
});

export const activity = (changes: Partial<Activity> = {}): Activity => ({
  id: 1,
  kind: "user",
  type: "note",
  salespersonName: "Sam Carter",
  recordType: "deal",
  recordId: 1,
  recordName: "Fleet renewal",
  description: "Asked for a revised quote.",
  occurredAt: "2026-06-17T09:00:00Z",
  followUpDate: null,
  followUpDone: false,
  editable: true,
  ...changes,
});

/** A board holding these cards, with totals as the server would work them out. */
export function pipeline(cards: Deal[]): Pipeline {
  const totals = (of: Deal[]) => ({
    count: of.length,
    forecastValueCents: of.reduce((sum, card) => sum + card.forecastValueCents, 0),
    expectedRevenueCents: of.reduce(
      (sum, card) => sum + Math.round((card.forecastValueCents * card.probability) / 100),
      0,
    ),
  });
  return {
    columns: STAGES.map((stage) => {
      const inStage = cards.filter((card) => card.stage === stage);
      return {
        stage,
        totals: totals(inStage),
        actualValueCents:
          stage === "won"
            ? inStage.reduce((sum, card) => sum + (card.actualValueCents ?? 0), 0)
            : null,
        cards: inStage,
      };
    }),
    openTotals: totals(cards.filter((card) => isOpenStage(card.stage))),
  };
}

/** A dashboard with a little of everything, unless changed. */
export const dashboard = (changes: Partial<Dashboard> = {}): Dashboard => ({
  headline: {
    openValueCents: 30_100_000,
    expectedRevenueCents: 15_298_000,
    wonRevenueCents: 6_530_000,
    wonCount: 3,
  },
  funnel: [
    { stage: "new", count: 8, forecastValueCents: 80_000, fromPrevious: null },
    { stage: "qualified", count: 6, forecastValueCents: 60_000, fromPrevious: 75 },
    { stage: "proposal", count: 4, forecastValueCents: 40_000, fromPrevious: 67 },
    { stage: "negotiation", count: 2, forecastValueCents: 20_000, fromPrevious: 50 },
    { stage: "won", count: 1, forecastValueCents: 10_000, fromPrevious: 50 },
  ],
  lost: { count: 2, forecastValueCents: 1_370_000 },
  months: Array.from({ length: 12 }, (_, i) => ({
    month: `2026-${String(i + 1).padStart(2, "0")}-01`,
    wonRevenueCents: i * 100_000,
    wonCount: i,
  })),
  followUps: {
    overdue: [],
    today: [activity({ description: "Confirm the demo time.", followUpDate: "2026-06-17" })],
    upcoming: [],
  },
  recentActivity: [activity()],
  ...changes,
});

export function fakeGateways() {
  const organizations: Mocked<OrganizationGateway> = {
    list: vi.fn().mockResolvedValue([organization()]),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    retire: vi.fn(),
    restore: vi.fn(),
  };
  const contacts: Mocked<ContactGateway> = {
    list: vi.fn().mockResolvedValue([contact()]),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    retire: vi.fn(),
    restore: vi.fn(),
  };
  const deals: Mocked<DealGateway> = {
    list: vi.fn().mockResolvedValue([deal()]),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn().mockResolvedValue(deal()),
    restore: vi.fn().mockResolvedValue(deal()),
    move: vi.fn().mockResolvedValue(deal()),
    reopen: vi.fn().mockResolvedValue(deal()),
    pipeline: vi.fn().mockResolvedValue(pipeline([deal()])),
  };
  const activities: Mocked<ActivityGateway> = {
    timeline: vi.fn().mockResolvedValue([activity()]),
    add: vi.fn().mockResolvedValue(activity()),
    update: vi.fn().mockResolvedValue(activity()),
    completeFollowUp: vi.fn().mockResolvedValue(activity()),
  };
  const summary: Mocked<DashboardGateway> = {
    get: vi.fn().mockResolvedValue(dashboard()),
  };
  const settings: Mocked<SettingsGateway> = {
    get: vi.fn().mockResolvedValue({
      salespersonName: "Sam Carter",
      closedDealRetentionDays: 30,
      dealReopeningDays: 30,
    }),
    update: vi.fn(),
  };
  return {
    organizations,
    contacts,
    deals,
    activities,
    dashboard: summary,
    settings,
  } satisfies Gateways;
}

/** What the app wraps every screen in, but with stand-ins for the server. */
export function appProviders(gateways: Gateways) {
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function AppProviders({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queries}>
        <GatewayProvider gateways={gateways}>
          <ToasterProvider>{children}</ToasterProvider>
        </GatewayProvider>
      </QueryClientProvider>
    );
  };
}

/** Renders a screen as the app would. */
export function renderScreen(ui: ReactNode, gateways: Gateways = fakeGateways()) {
  return render(ui, { wrapper: appProviders(gateways) });
}
