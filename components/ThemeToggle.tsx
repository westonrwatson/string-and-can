"use client";

import { useTheme } from "@/components/ThemeProvider";
import type { Theme } from "@/lib/theme";

const OPTIONS: { id: Theme; symbol: string; label: string }[] = [
  { id: "light", symbol: "☀", label: "Light mode" },
  { id: "dark", symbol: "☽", label: "Dark mode" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`theme-toggle__option${
            theme === opt.id ? " theme-toggle__option--active" : ""
          }`}
          aria-pressed={theme === opt.id}
          aria-label={opt.label}
          title={opt.label}
          onClick={() => setTheme(opt.id)}
        >
          <span className="theme-toggle__symbol" aria-hidden="true">
            {opt.symbol}
          </span>
        </button>
      ))}
    </div>
  );
}
