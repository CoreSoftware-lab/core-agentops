import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function RunDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
  );
  const { data: run } = await supabase.from("runs").select("*").eq("run_id", id).maybeSingle();
  const { data: steps } = await supabase.from("steps").select("*").eq("run_id", id);
  const stepIds = (steps ?? []).map((s: any) => s.step_id);
  const { data: tools } = await supabase.from("tool_calls").select("*").in("step_id", stepIds);
  const { data: models } = await supabase.from("model_calls").select("*").in("step_id", stepIds);
  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Run {id}</h1>
      <pre className="bg-gray-100 p-3 rounded text-xs">{JSON.stringify(run, null, 2)}</pre>
      <h2 className="text-xl font-semibold">Steps ({steps?.length ?? 0})</h2>
      <pre className="bg-gray-100 p-3 rounded text-xs">{JSON.stringify(steps, null, 2)}</pre>
      <h2 className="text-xl font-semibold">Tool Calls ({tools?.length ?? 0})</h2>
      <pre className="bg-gray-100 p-3 rounded text-xs">{JSON.stringify(tools, null, 2)}</pre>
      <h2 className="text-xl font-semibold">Model Calls ({models?.length ?? 0})</h2>
      <pre className="bg-gray-100 p-3 rounded text-xs">{JSON.stringify(models, null, 2)}</pre>
    </main>
  );
}
