"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    await supabase.auth.signInWithOtp({ email });
    setSent(true);
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">AgentOps Monitor</h1>
        {sent ? <p>Check your email for a magic link.</p> : (
          <>
            <input className="w-full rounded border px-3 py-2" type="email" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)} required />
            <button className="w-full rounded bg-black px-3 py-2 text-white" type="submit">Send magic link</button>
          </>
        )}
      </form>
    </main>
  );
}
