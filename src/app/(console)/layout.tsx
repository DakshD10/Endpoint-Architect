import { AppNav } from "@/components/ui/app-nav";
import TamboRootProvider from "@/components/tambo/tambo-provider-wrapper";

/**
 * Nested layout for Dashboard and Specs routes only.
 * Does NOT output html/body (those live in root app/layout.tsx).
 * SSR-safe: deterministic structure, no client-only logic.
 */
export const metadata = {
  title: "Specs | Endpoint Architect",
  description: "Manage OpenAPI specs",
};

export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background bg-[radial-gradient(1100px_circle_at_18%_8%,hsl(var(--primary)/0.10),transparent_55%),radial-gradient(900px_circle_at_82%_18%,hsl(var(--accent)/0.55),transparent_52%)]">
      <AppNav />
      {/* TamboRootProvider ensures TamboProvider wraps all AI-driven UI in this area.
          It's a client component that is hydration-safe and non-conditional. */}
      <TamboRootProvider>{children}</TamboRootProvider>
    </div>
  );
}
