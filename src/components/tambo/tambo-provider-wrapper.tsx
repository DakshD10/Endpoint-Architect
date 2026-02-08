"use client";

import * as React from "react";
import { TamboProvider } from "@tambo-ai/react";
import { TamboMcpProvider } from "@tambo-ai/react/mcp";
import { components, tools } from "@/lib/tambo";
import { useMcpServers } from "./mcp-config-modal";

/**
 * Hydration-safe wrapper that mounts a TamboProvider on the client.
 * Keeps consistent SSR markup (server renders a container) and then
 * renders TamboProvider after mount to avoid hydration mismatch.
 */
export default function TamboRootProvider({ children }: { children: React.ReactNode }) {
  const mcpServers = useMcpServers();
  const [mounted, setMounted] = React.useState(false);
  const [contextKey, setContextKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMounted(true);
    try {
      let key = localStorage.getItem("tambo-demo-context-key");
      if (!key) {
        key = crypto.randomUUID();
        localStorage.setItem("tambo-demo-context-key", key);
      }
      setContextKey(key);
    } catch {
      // localStorage unavailable - proceed without contextKey
      setContextKey(null);
    }
  }, []);

  if (!mounted) {
    // Server and first client render: return structural placeholder only.
    return <div>{children}</div>;
  }

  return (
    <TamboProvider
      apiKey={process.env.NEXT_PUBLIC_TAMBO_API_KEY!}
      tamboUrl={process.env.NEXT_PUBLIC_TAMBO_URL!}
      components={components}
      tools={tools}
      mcpServers={mcpServers}
      contextKey={contextKey ?? undefined}
    >
      <TamboMcpProvider>{children}</TamboMcpProvider>
    </TamboProvider>
  );
}
