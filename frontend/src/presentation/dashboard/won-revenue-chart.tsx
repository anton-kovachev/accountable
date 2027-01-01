"use client";

import { useState } from "react";
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { isLabelBelow } from "@/application/dashboard-view-model";
import type { MonthFigures } from "@/domain/dashboard";

import { formatMoney, formatMonth, formatMonthAndYear, formatShortMoney } from "../format";
import { alternate, MonthTick } from "./month-axis";
import { fittingLabels, LABEL_ABOVE, LABEL_BELOW } from "./point-labels";

const HEIGHT = 200;
const TOP = 24;
const AXIS_HEIGHT = 40;
/** The chart's width before it has been measured. */
const FIRST_WIDTH = 600;

export function WonRevenueChart({ months }: { months: MonthFigures[] }) {
  const [width, setWidth] = useState(FIRST_WIDTH);
  const values = months.map((each) => each.wonRevenueCents);
  const data = months.map((each) => ({
    month: formatMonth(each.month),
    revenue: each.wonRevenueCents,
  }));
  const labels = values.map(formatShortMoney);
  const fitting = fittingLabels(labels, values, width, HEIGHT - TOP - AXIS_HEIGHT);

  return (
    <section className="panel revenue" aria-label="Won revenue by month">
      <h2>Won revenue by month</h2>
      {/* The list after the drawing says the same for screen readers. */}
      <div className="chart" aria-hidden="true">
        <ResponsiveContainer
          width="100%"
          height={HEIGHT}
          initialDimension={{ width: FIRST_WIDTH, height: HEIGHT }}
          onResize={setWidth}
        >
          <LineChart
            data={data}
            margin={{ top: TOP, right: 0, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            {/* The tall axis leaves room for a value under the lowest point. */}
            <XAxis
              dataKey="month"
              scale="band"
              height={AXIS_HEIGHT}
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
                  {fitting.has(index ?? 0) && (
                    <text
                      x={cx}
                      y={(cy ?? 0) + (isLabelBelow(values, index ?? 0) ? LABEL_BELOW : LABEL_ABOVE)}
                      textAnchor="middle"
                      className={`point ${alternate(index ?? 0, months.length) ?? ""}`}
                    >
                      {labels[index ?? 0]}
                    </text>
                  )}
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
