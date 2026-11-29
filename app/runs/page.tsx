export default function RunsPage() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold">Runs</h1>
      <p className="mt-2 text-gray-600">Recent agent runs across your projects.</p>
      <div className="mt-6 border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr><th className="text-left p-3">Run</th><th className="text-left p-3">Project</th><th className="text-left p-3">Status</th><th className="text-left p-3">Cost</th><th className="text-left p-3">Duration</th></tr>
          </thead>
          <tbody>
            <tr><td className="p-3 text-gray-400" colSpan={5}>No runs yet. Send your first trace to POST /v1/spans.</td></tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
