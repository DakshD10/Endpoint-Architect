import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata = {
  title: "Endpoint Architect",
  description: "Endpoint Architect with Tambo AI",
};

/**
 * Root layout: 100% static for SSR/hydration stability.
 * No hooks, no conditional className, no client-only logic.
 * Static body class only; all dynamic UI lives in client components below.
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased bg-background text-foreground transition-colors duration-200">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
