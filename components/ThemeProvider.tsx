"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
const STORAGE_KEY = "iyad-center-theme";
const ThemeContext = createContext<{
  theme: Theme;
  toggle: () => void;
} | null>(null);

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let initial: Theme = "light";
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      initial =
        saved === "dark" || saved === "light"
          ? saved
          : window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    } catch {
      // Use the light theme when browser storage is unavailable.
    }
    document.documentElement.dataset.theme = initial;
    setTheme(initial);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The selected theme remains active until the page is closed.
    }
  }, [ready, theme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggle: () =>
          setTheme((value) => (value === "dark" ? "light" : "dark")),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const context = useContext(ThemeContext);
  if (!context) return null;

  const nextTheme = context.theme === "dark" ? "light" : "dark";
  const label =
    nextTheme === "dark" ? "تفعيل الوضع الليلي" : "تفعيل الوضع النهاري";

  return (
    <button
      type="button"
      onClick={context.toggle}
      aria-label={label}
      title={label}
      className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-line px-3 text-forest transition hover:bg-forest-soft cursor-pointer"
    >
      {context.theme === "dark" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
        </svg>
      )}
      {showLabel && <span className="text-sm">{label}</span>}
    </button>
  );
}
