import uuid, time, requests

class AgentOps:
    def __init__(self, api_key, project_id, endpoint="http://localhost:3000/v1/spans"):
        self.api_key = api_key
        self.project_id = project_id
        self.endpoint = endpoint
        self.buffer = []

    def run(self, name, fn):
        run_id = str(uuid.uuid4())
        start = time.time()
        self.buffer.append({"type": "run", "data": {"run_id": run_id, "agent_name": name, "started_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(start)), "status": "running"}})
        try:
            r = fn()
            self.buffer.append({"type": "run", "data": {"run_id": run_id, "status": "ok", "ended_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}})
            return r
        except Exception as e:
            self.buffer.append({"type": "run", "data": {"run_id": run_id, "status": "error", "error": str(e), "ended_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}})
            raise

    def record_tool(self, tool_name, args, result_summary, duration_ms, status):
        self.buffer.append({"type": "tool_call", "data": {"tool_name": tool_name, "args": args, "result_summary": result_summary, "duration_ms": duration_ms, "status": status}})

    def record_model(self, model, provider, prompt_tokens, completion_tokens, latency_ms):
        self.buffer.append({"type": "model_call", "data": {"model": model, "provider": provider, "prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens, "latency_ms": latency_ms, "cost_usd": 0, "status": "ok"}})

    def flush(self):
        requests.post(self.endpoint, json={"spans": self.buffer}, headers={"Authorization": f"Bearer {self.api_key}"})
        self.buffer = []
