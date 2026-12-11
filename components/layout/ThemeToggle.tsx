"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SymbolSwap } from "@/components/ui/SymbolSwap";
import { applyTheme, readTheme, storeTheme, type Theme } from "@/lib/theme";

/**
 * The class itself is set before paint by the inline script in
 * `app/layout.tsx`; this only mirrors it into React state after mount so the
 * server and client first renders agree.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => setTheme(readTheme()), []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    storeTheme(next);
  }

  const dark = theme === "dark";
  const Icon = dark ? Sun : Moon;
  const label = dark ? "Switch to light" : "Switch to dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <SymbolSwap id={dark ? "sun" : "moon"}>
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </SymbolSwap>
    </Button>
  );
}
