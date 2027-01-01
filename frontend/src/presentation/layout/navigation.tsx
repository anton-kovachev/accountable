"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const SECTIONS = [
  { href: "/", label: "Dashboard" },
  { href: "/organizations", label: "Organizations" },
  { href: "/contacts", label: "Contacts" },
  { href: "/deals", label: "Deals" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/settings", label: "Settings" },
] as const;

/** A record's own page keeps its section marked. */
function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      {SECTIONS.map((section) => (
        <Link
          key={section.href}
          href={section.href}
          aria-current={isCurrent(pathname, section.href) ? "page" : undefined}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
