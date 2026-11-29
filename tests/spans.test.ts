import { describe, it, expect } from "vitest";
import { calcCost } from "../lib/cost";

describe("span ingestion logic", () => {
  it("calcCost computes gpt-4o-mini", () => {
    expect(calcCost("gpt-4o-mini", 1_000_000, 0)).toBeCloseTo(0.15, 3);
  });
  it("calcCost returns 0 unknown", () => {
    expect(calcCost("nope", 100, 100)).toBe(0);
  });
});