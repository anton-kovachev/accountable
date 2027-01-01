"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";

import type { MonthFigures } from "@/domain/dashboard";

import { formatCount, formatMonth, formatMonthAndYear } from "../format";
import { MonthTick } from "./month-axis";

export function WonCountChart({ months }: { months: MonthFigures[] }) {
  const data = months.map((each) => ({
    month: formatMonth(each.month),
    count: each.wonCount,
  }));

  return (
    <section className="panel counts" aria-label="Deals won by month">
      <h2>Deals won by month</h2>
      {/* The list after the drawing says the same for screen readers. */}
      <div className="chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height={200} initialDimension={{ width: 600, height: 200 }}>
          <BarChart
            data={data}
            margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
            barCategoryGap="20%"
            accessibilityLayer={false}
          >
            <XAxis
              dataKey="month"
              height={24}
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={<MonthTick />}
            />
            <YAxis hide domain={[0, "dataMax"]} />
            <Bar
              dataKey="count"
              fill="var(--cerulean)"
              radius={4}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="count"
                position="top"
                offset={6}
                className="point"
                fill="var(--ink)"
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="visually-hidden">
        {months.map((each) => (
          <li key={each.month}>
            {formatMonthAndYear(each.month)}: {formatCount(each.wonCount)}
          </li>
        ))}
      </ul>
    </section>
  );
}
