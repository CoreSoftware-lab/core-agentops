import { describe, it, expect } from "vitest";
import { calcCost } from "../lib/cost";

describe("calcCost", () => {
  it("computes gpt-4o cost", () => {
    expect(calcCost("gpt-4o", 1_000_000, 500_000)).toBeCloseTo(2.5 + 5, 3);
  });
  it("returns 0 for unknown model", () => {
    expect(calcCost("unknown", 1000, 1000)).toBe(0);
  });
});
