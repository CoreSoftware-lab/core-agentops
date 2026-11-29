import Link from "next/link";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900">
        <nav className="border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-bold text-lg">AgentOps Monitor</Link>
            <div className="flex gap-6 text-sm">
              <Link href="/runs">Runs</Link>
              <Link href="/docs">Docs</Link>
              <Link href="/settings">Settings</Link>
              <Link href="/signup" className="px-4 py-2 bg-black text-white rounded-lg">Start free</Link>
            </div>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
