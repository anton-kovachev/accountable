"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import { useSettings } from "@/application/use-settings";

import { Navigation } from "./navigation";

const subscribe = () => () => {};
const today = () =>
  new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
// Pages are built ahead of time, so the date is only filled in once in the browser.
const noDate = () => "";

export function AppShell({ children }: { children: ReactNode }) {
  const date = useSyncExternalStore(subscribe, today, noDate);
  const salespersonName = useSettings().data?.salespersonName;
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="top">
        <span className="wordmark">Accountable</span>
        <Navigation />
        <span className="who">{[salespersonName, date].filter(Boolean).join(", ")}</span>
      </header>
      <main id="content">{children}</main>
    </>
  );
}
