export default function DocsPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-10 prose">
      <h1 className="text-2xl font-bold">Quickstart</h1>
      <p className="mt-4">Send your first trace in under 60 seconds.</p>
      <pre className="mt-6 bg-gray-900 text-gray-100 p-4 rounded-xl overflow-x-auto text-sm">{`curl -X POST https://your-deployment/v1/spans \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"spans":[{"runId":"r1","stepId":"s1","kind":"run","name":"hello","status":"ok"}]}'`}</pre>
      <p className="mt-4 text-gray-600">You should see the run appear in the Runs page within seconds.</p>
    </main>
  );
}
