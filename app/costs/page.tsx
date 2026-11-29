import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function CostsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } });
  const { data: models } = await supabase.from("model_calls").select("model, cost_usd");
  const agg: Record<string, number> = {};
  for (const m of models ?? []) agg[m.model] = (agg[m.model] ?? 0) + Number(m.cost_usd);
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Costs by model</h1>
      <ul>{Object.entries(agg).map(([m, c]) => <li key={m}>{m}: ${c.toFixed(4)}</li>)}</ul>
    </main>
  );
}
