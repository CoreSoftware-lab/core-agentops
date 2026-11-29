import assert from "node:assert";
const P = { "gpt-4o": [2.5, 10], "gpt-4o-mini": [0.15, 0.6] };
function calcCost(model, pt, ct) {
  const p = P[model] || [0, 0];
  return (pt * p[0] + ct * p[1]) / 1e6;
}
assert.strictEqual(calcCost("gpt-4o", 1000000, 500000), 7.5);
assert.strictEqual(calcCost("unknown", 1000, 1000), 0);
console.log("cost tests passed");
