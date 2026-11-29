import assert from "node:assert";
// validate span body shape
function validate(body) {
  if (!body || !Array.isArray(body.spans)) return { ok: false, reason: "missing spans" };
  if (body.spans.length > 500) return { ok: false, reason: "too many" };
  for (const s of body.spans) {
    if (!["run","step","tool_call","model_call"].includes(s.type)) return { ok: false, reason: "bad type" };
    if (!s.data || typeof s.data !== "object") return { ok: false, reason: "bad data" };
  }
  return { ok: true };
}
assert.deepStrictEqual(validate({ spans: [{ type: "run", data: { run_id: "1" } }] }), { ok: true });
assert.deepStrictEqual(validate({ spans: [] }), { ok: true });
assert.deepStrictEqual(validate({}), { ok: false, reason: "missing spans" });
assert.deepStrictEqual(validate({ spans: Array(501).fill({ type: "run", data: {} }) }), { ok: false, reason: "too many" });
assert.deepStrictEqual(validate({ spans: [{ type: "x", data: {} }] }), { ok: false, reason: "bad type" });
console.log("ingest tests passed");
