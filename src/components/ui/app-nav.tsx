"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import * as React from "react";

function isDashboardPath(pathname: string) {
  return pathname === "/" || pathname.startsWith("/specs/");
}

export function AppNav() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = React.useMemo(() => {
    return [
      { href: "/", label: "Dashboard", key: "dashboard" as const },
      { href: "/chat", label: "Chat", key: "chat" as const },
    ];
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border/50 bg-background/75 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center px-4 md:px-6 gap-4">
        <Link
          href="/"
          className="font-semibold text-foreground tracking-tight text-[15px] md:text-base hover:opacity-95 transition"
        >
          Endpoint Architect
        </Link>
        <nav
          className={
            "flex items-center gap-1.5 rounded-full bg-card/60 p-1 shadow-sm ring-1 ring-border/50 " +
            "max-w-[calc(100vw-11.5rem)] overflow-x-auto whitespace-nowrap " +
            "[&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-thumb]:bg-muted-foreground/20"
          }
          aria-label="Global navigation"
        >
          {navItems.map(({ href, label, key }) => {
            const isActive =
              key === "dashboard" ? isDashboardPath(pathname) : pathname.startsWith("/chat");
            return (
              <Link
                key={`${href}-${label}`}
                href={href}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/15"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle theme"
            className={
              "inline-flex h-9 w-9 items-center justify-center rounded-full " +
              "bg-card/60 backdrop-blur-md shadow-sm ring-1 ring-border/50 transition-colors " +
              "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            }
            onClick={() => {
              if (!mounted) return;
              setTheme(resolvedTheme === "dark" ? "light" : "dark");
            }}
          >
            {mounted && resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-muted-foreground" />
            ) : (
              <Moon className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
