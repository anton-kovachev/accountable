import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Navigation } from "@/presentation/layout/navigation";

const pathname = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

const SECTIONS = [
  ["Dashboard", "/"],
  ["Organizations", "/organizations"],
  ["Contacts", "/contacts"],
  ["Deals", "/deals"],
  ["Pipeline", "/pipeline"],
  ["Settings", "/settings"],
] as const;

function currentLinks() {
  return screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent);
}

describe("FE-10: navigation", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it("links every section", () => {
    render(<Navigation />);

    const navigation = screen.getByRole("navigation", { name: "Main" });
    for (const [label, href] of SECTIONS) {
      expect(within(navigation).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });

  it.each(SECTIONS)("marks %s as the current page", (label, href) => {
    pathname.current = href;

    render(<Navigation />);

    expect(currentLinks()).toEqual([label]);
  });

  it("keeps the section marked on a record's own page", () => {
    pathname.current = "/organizations/7";

    render(<Navigation />);

    expect(currentLinks()).toEqual(["Organizations"]);
  });
});
