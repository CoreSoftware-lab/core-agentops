export default function SettingsPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold">Settings</h1>
      <section className="mt-6">
        <h2 className="font-semibold">API Keys</h2>
        <p className="text-gray-600 text-sm mt-1">Use a Bearer token to authenticate POST /v1/spans.</p>
        <div className="mt-4 p-4 border border-gray-200 rounded-xl text-sm text-gray-500">
          No API keys yet. Create one to start sending traces.
        </div>
      </section>
    </main>
  );
}
