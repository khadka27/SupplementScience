"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ModeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const handleToggle = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative inline-flex items-center justify-center rounded-full w-10 h-10 transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer"
      onClick={handleToggle}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={mounted ? isDark : undefined}
    >
      {mounted ? (
        isDark ? (
          <Sun
            className="h-[1.15rem] w-[1.15rem] text-amber-400"
            aria-hidden="true"
          />
        ) : (
          <Moon
            className="h-[1.15rem] w-[1.15rem] text-slate-700"
            aria-hidden="true"
          />
        )
      ) : (
        <Moon className="h-[1.15rem] w-[1.15rem] opacity-0" aria-hidden="true" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
