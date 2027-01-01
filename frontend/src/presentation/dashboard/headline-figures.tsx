import type { HeadlineFigures as Figures } from "@/domain/dashboard";

import { formatCount, formatMoney } from "../format";

export function HeadlineFigures({ figures }: { figures: Figures }) {
  const shown = [
    ["Open pipeline", formatMoney(figures.openValueCents)],
    ["Expected revenue", formatMoney(figures.expectedRevenueCents)],
    ["Won this month", formatMoney(figures.wonRevenueCents)],
    ["Deals won this month", formatCount(figures.wonCount)],
  ];
  return (
    <section className="panel figures" aria-label="Headline figures">
      <dl>
        {shown.map(([label, figure]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="num">{figure}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
