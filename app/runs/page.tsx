import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function RunsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } }
  );
  const { data: runs } = await supabase.from("runs").select("*").order("created_at", { ascending: false }).limit(50);
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Runs</h1>
      <table className="w-full text-sm">
        <thead><tr className="text-left border-b"><th>Agent</th><th>Status</th><th>Tokens</th><th>Cost</th><th>Started</th></tr></thead>
        <tbody>
          {(runs ?? []).map((r: any) => (
            <tr key={r.id} className="border-b">
              <td className="py-2">{r.agent_name}</td>
              <td>{r.status}</td>
              <td>{r.total_tokens}</td>
              <td>${Number(r.total_cost_usd).toFixed(4)}</td>
              <td>{r.started_at ? new Date(r.started_at).toLocaleString() : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
