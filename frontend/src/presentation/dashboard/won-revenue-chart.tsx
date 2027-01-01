"use client";

import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { isLabelBelow } from "@/application/dashboard-view-model";
import type { MonthFigures } from "@/domain/dashboard";

import { formatMoney, formatMonth, formatMonthAndYear, formatShortMoney } from "../format";
import { alternate, MonthTick } from "./month-axis";

export function WonRevenueChart({ months }: { months: MonthFigures[] }) {
  const values = months.map((each) => each.wonRevenueCents);
  const data = months.map((each) => ({
    month: formatMonth(each.month),
    revenue: each.wonRevenueCents,
  }));

  return (
    <section className="panel revenue" aria-label="Won revenue by month">
      <h2>Won revenue by month</h2>
      {/* The list after the drawing says the same for screen readers. */}
      <div className="chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height={200} initialDimension={{ width: 600, height: 200 }}>
          <LineChart
            data={data}
            margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            {/* The tall axis leaves room for a value under the lowest point. */}
            <XAxis
              dataKey="month"
              scale="band"
              height={40}
              tickMargin={18}
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={<MonthTick />}
            />
            <YAxis hide domain={[0, "dataMax"]} />
            <Line
              dataKey="revenue"
              stroke="var(--green-text)"
              strokeWidth={3}
              isAnimationActive={false}
              dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) => (
                <g key={index}>
                  <circle cx={cx} cy={cy} r={4} fill="var(--green-text)" />
                  <text
                    x={cx}
                    y={(cy ?? 0) + (isLabelBelow(values, index ?? 0) ? 20 : -10)}
                    textAnchor="middle"
                    className={`point ${alternate(index ?? 0, months.length) ?? ""}`}
                  >
                    {formatShortMoney(values[index ?? 0] ?? 0)}
                  </text>
                </g>
              )}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ul className="visually-hidden">
        {months.map((each) => (
          <li key={each.month}>
            {formatMonthAndYear(each.month)}: {formatMoney(each.wonRevenueCents)}
          </li>
        ))}
      </ul>
    </section>
  );
}
