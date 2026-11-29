import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="max-w-5xl mx-auto px-6 py-24 text-center">
        <h1 className="text-5xl font-bold tracking-tight">Observability for AI agents</h1>
        <p className="mt-6 text-xl text-gray-600">
          Traces, tool calls, token &amp; cost, latency, and errors — for every agent run. Ship agents you can actually debug.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/signup" className="px-6 py-3 bg-black text-white rounded-lg font-medium">Start free</Link>
          <Link href="/docs" className="px-6 py-3 border border-gray-300 rounded-lg font-medium">Read docs</Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-8">
        {[
          { t: "Trace every run", d: "Waterfall of steps, tool calls, and model calls with timings." },
          { t: "Know your cost", d: "Per-run and per-model cost from real token usage." },
          { t: "Catch failures", d: "Error rates, retries, and slow spans surfaced automatically." },
        ].map((f) => (
          <div key={f.t} className="p-6 border border-gray-200 rounded-xl">
            <h3 className="font-semibold text-lg">{f.t}</h3>
            <p className="mt-2 text-gray-600">{f.d}</p>
          </div>
        ))}
      </section>

      <section className="max-w-5xl mx-auto px-6 py-16 text-center">
        <h2 className="text-3xl font-bold">Simple pricing</h2>
        <p className="mt-4 text-gray-600">$49 / seat / month + usage overage. Free tier: 10k runs/mo.</p>
        <Link href="/signup" className="mt-8 inline-block px-6 py-3 bg-black text-white rounded-lg font-medium">Get started</Link>
      </section>
    </main>
  );
}
