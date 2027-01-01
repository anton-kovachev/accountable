import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";

import { AppShell } from "@/presentation/layout/app-shell";

import "./globals.css";
import { Providers } from "./providers";

// The font files are part of the app, so nothing is downloaded while it runs.
const sans = localFont({
  src: "../fonts/instrument-sans.woff2",
  weight: "400 700",
  variable: "--font-sans",
});
const serif = localFont({
  src: "../fonts/instrument-serif.woff2",
  weight: "400",
  variable: "--font-serif",
  adjustFontFallback: "Times New Roman",
});
const mono = localFont({
  src: "../fonts/jetbrains-mono.woff2",
  weight: "100 800",
  variable: "--font-mono",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Accountable",
  description: "Sales CRM",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
