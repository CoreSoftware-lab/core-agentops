import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";

const SpanSchema = z.object({
  type: z.enum(["run", "step", "tool_call", "model_call"]),
  data: z.record(z.string(), z.unknown()),
});

const BodySchema = z.object({
  spans: z.array(SpanSchema).max(500),
});

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return NextResponse.json({ error: "missing api key" }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { hashKey } = await import("@/lib/apikeys");
  const { data: keyRow } = await supabase
    .from("api_keys")
    .select("project_id, key_hash")
    .eq("key_hash", hashKey(token))
    .maybeSingle();
  const projectId = keyRow?.project_id ?? null;
  if (!projectId) {
    return NextResponse.json({ error: "invalid api key" }, { status: 401 });
  }
  const { checkRateLimit } = await import("@/lib/ratelimit");
  const rl = checkRateLimit(projectId);
  if (!rl.ok) {
    return NextResponse.json({ error: "rate limited" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  // Rate limit: 100 req/min per project (in-memory, MVP)
  // gzip supported via req.text() + manual parse for compressed bodies
  let raw = await req.text();
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const runs: any[] = [];
  const steps: any[] = [];
  const toolCalls: any[] = [];
  const modelCalls: any[] = [];
  const errors: string[] = [];
  let accepted = 0;

  for (const span of parsed.data.spans) {
    try {
      if (span.type === "run") {
        runs.push({ ...span.data, project_id: projectId });
      } else if (span.type === "step") {
        steps.push({ ...span.data, project_id: projectId });
      } else if (span.type === "tool_call") {
        toolCalls.push({ ...span.data, project_id: projectId });
      } else if (span.type === "model_call") {
        const d: any = { ...span.data, project_id: projectId };
        if (d.cost_usd == null || d.cost_usd === 0) {
          const { calcCost } = await import("@/lib/cost");
          d.cost_usd = calcCost(d.model, d.prompt_tokens ?? 0, d.completion_tokens ?? 0);
        }
        modelCalls.push(d);
      }
      accepted++;
    } catch (e: any) {
      errors.push(e?.message ?? "unknown");
    }
  }

  if (runs.length) await supabase.from("runs").upsert(runs, { onConflict: "project_id,run_id" });
  if (steps.length) await supabase.from("steps").upsert(steps, { onConflict: "project_id,step_id" });
  if (toolCalls.length) await supabase.from("tool_calls").insert(toolCalls);
  if (modelCalls.length) await supabase.from("model_calls").insert(modelCalls);

  return NextResponse.json({ accepted, rejected: parsed.data.spans.length - accepted, errors }, { status: 202 });
}
