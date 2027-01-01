"use client";

import { useDashboard } from "@/application/use-dashboard";

import { ErrorState, Loading } from "../shared/states";
import { FollowUpList } from "./follow-up-list";
import { HeadlineFigures } from "./headline-figures";
import { RecentActivity } from "./recent-activity";
import { SalesFunnel } from "./sales-funnel";
import { WonCountChart } from "./won-count-chart";
import { WonRevenueChart } from "./won-revenue-chart";

export function DashboardView() {
  const query = useDashboard();
  const dashboard = query.data;

  let content;
  if (query.error) {
    content = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  } else if (!dashboard) {
    content = <Loading />;
  } else {
    content = (
      <div className="dashboard">
        <HeadlineFigures figures={dashboard.headline} />
        <SalesFunnel steps={dashboard.funnel} lost={dashboard.lost} />
        <FollowUpList followUps={dashboard.followUps} />
        <WonRevenueChart months={dashboard.months} />
        <WonCountChart months={dashboard.months} />
        <RecentActivity activities={dashboard.recentActivity} />
      </div>
    );
  }

  return (
    <>
      {/* The figures speak for themselves; the heading is for screen readers. */}
      <h1 className="visually-hidden">Dashboard</h1>
      {content}
    </>
  );
}
