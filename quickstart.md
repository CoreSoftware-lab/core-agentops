# AgentOps Monitor — Hello Trace Quickstart

## 1. Install
\`\`\`bash
npm install @agentops/sdk
\`\`\`

## 2. Init
\`\`\`ts
import { AgentOps } from "@agentops/sdk";
const ao = new AgentOps({ apiKey: process.env.AGENTOPS_API_KEY!, projectId: "demo" });
\`\`\`

## 3. Record a trace
\`\`\`ts
await ao.run("hello-agent", async () => {
  await ao.step("greet", "llm", async () => {
    ao.recordModel({ model: "gpt-4o-mini", provider: "openai", promptTokens: 12, completionTokens: 8, latencyMs: 120 });
  });
  ao.recordTool("search", { q: "hi" }, "found", 45, "ok");
});
await ao.flush();
\`\`\`

## 4. View
Open dashboard at http://localhost:3000/runs to see the trace.
\`\`\`env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
\`\`\`
