export interface AgentOpsConfig { apiKey: string; projectId: string; endpoint?: string; }

export class AgentOps {
  private cfg: AgentOpsConfig;
  private buffer: any[] = [];
  constructor(cfg: AgentOpsConfig) { this.cfg = cfg; }
  private push(span: any) { this.buffer.push(span); }

  async run(name: string, fn: () => Promise<any>) {
    const runId = crypto.randomUUID();
    const start = Date.now();
    this.push({ type: "run", data: { run_id: runId, agent_name: name, started_at: new Date(start).toISOString(), status: "running" } });
    try {
      const r = await fn();
      this.push({ type: "run", data: { run_id: runId, status: "ok", ended_at: new Date().toISOString() } });
      return r;
    } catch (e: any) {
      this.push({ type: "run", data: { run_id: runId, status: "error", error: e?.message, ended_at: new Date().toISOString() } });
      throw e;
    }
  }

  step(name: string, type: "llm" | "tool" | "agent", fn: () => Promise<any>) {
    return fn();
  }

  recordTool(tool_name: string, args: any, result_summary: string, durationMs: number, status: string) {
    this.push({ type: "tool_call", data: { tool_name, args, result_summary, duration_ms: durationMs, status } });
  }

  recordModel(m: { model: string; provider: string; promptTokens: number; completionTokens: number; latencyMs: number }) {
    this.push({ type: "model_call", data: { model: m.model, provider: m.provider, prompt_tokens: m.promptTokens, completion_tokens: m.completionTokens, latency_ms: m.latencyMs, cost_usd: 0, status: "ok" } });
  }

  async flush() {
    const endpoint = this.cfg.endpoint ?? "http://localhost:3000/v1/spans";
    await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.cfg.apiKey}` },
      body: JSON.stringify({ spans: this.buffer }),
    });
    this.buffer = [];
  }
}
