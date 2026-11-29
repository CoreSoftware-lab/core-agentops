// Cost calc (USD per 1M tokens). Update as providers change.
const PRICING: Record<string, { prompt: number; completion: number }> = {
  "gpt-4o": { prompt: 2.5, completion: 10 },
  "gpt-4o-mini": { prompt: 0.15, completion: 0.6 },
  "claude-3-5-sonnet": { prompt: 3, completion: 15 },
  "claude-3-haiku": { prompt: 0.25, completion: 1.25 },
};

export function calcCost(model: string, promptTokens: number, completionTokens: number): number {
  const p = PRICING[model] ?? { prompt: 0, completion: 0 };
  return (promptTokens * p.prompt + completionTokens * p.completion) / 1_000_000;
}
