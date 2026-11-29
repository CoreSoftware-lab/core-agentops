export default function SignupPage() {
  return (
    <main className="max-w-md mx-auto px-6 py-20">
      <h1 className="text-2xl font-bold">Start free</h1>
      <p className="mt-2 text-gray-600">10,000 runs/month free. No credit card.</p>
      <form className="mt-6 space-y-4">
        <input className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Email" type="email" />
        <button className="w-full px-4 py-2 bg-black text-white rounded-lg font-medium">Create account</button>
      </form>
    </main>
  );
}
