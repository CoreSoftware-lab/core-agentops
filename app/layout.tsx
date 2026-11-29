import Link from "next/link";
import { TooltipProvider } from "@/components/ui/tooltip";


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <TooltipProvider>
          <nav className="border-b border-border">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
              <Link href="/" className="font-semibold text-lg tracking-tight">AgentOps Monitor</Link>
              <div className="flex items-center gap-6 text-sm">
                <Link href="/runs" className="text-muted-foreground hover:text-foreground transition-colors">Runs</Link>
                <Link href="/projects" className="text-muted-foreground hover:text-foreground transition-colors">Projects</Link>
                <Link href="/costs" className="text-muted-foreground hover:text-foreground transition-colors">Costs</Link>
                <Link href="/docs" className="text-muted-foreground hover:text-foreground transition-colors">Docs</Link>
                <Link href="/settings" className="text-muted-foreground hover:text-foreground transition-colors">Settings</Link>
                <Link href="/signup" className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">Start free</Link>
              </div>
            </div>
          </nav>
          <main className="max-w-7xl mx-auto px-6 py-6">{children}</main>
        </TooltipProvider>
      </body>
    </html>
  );
}
