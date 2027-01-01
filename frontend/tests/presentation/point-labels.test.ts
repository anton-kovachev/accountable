import { describe, expect, it } from "vitest";

import { fittingLabels } from "@/presentation/dashboard/point-labels";

const VALUES = Array<number>(12).fill(100);

describe("fittingLabels", () => {
  it("writes every value that has room", () => {
    const labels = Array<string>(12).fill("$39.6k");

    expect(fittingLabels(labels, VALUES, 600, 136).size).toBe(12);
  });

  it("leaves out longer values that would run into each other, keeping the latest", () => {
    const labels = Array<string>(12).fill("39.600 $");

    expect([...fittingLabels(labels, VALUES, 600, 136)]).toEqual([11, 9, 7, 5, 3, 1]);
  });

  it("writes neighbours that sit at different heights", () => {
    const labels = Array<string>(12).fill("39.600 $");

    expect(fittingLabels(labels, [...VALUES.slice(1), 10], 600, 136)).toContain(10);
  });
});
