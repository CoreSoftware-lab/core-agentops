import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll() { return cookieStore.getAll(); }, setAll() {} } });
  const { data: projects } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Projects</h1>
      <ul className="space-y-2">
        {(projects ?? []).map((p: any) => <li key={p.id} className="rounded border p-3">{p.name} <span className="text-gray-500 text-sm">{p.id}</span></li>)}
      </ul>
      <form action="/api/projects" method="post" className="mt-4 flex gap-2">
        <input name="name" placeholder="New project name" className="rounded border px-3 py-2" required />
        <button className="rounded bg-black px-3 py-2 text-white" type="submit">Create</button>
      </form>
    </main>
  );
}
