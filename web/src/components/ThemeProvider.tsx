"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const STORAGE_KEY = "dealroom-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const routeDefault: Theme = pathname.startsWith("/p/") ? "light" : "dark";

  const [theme, setTheme] = useState<Theme>(routeDefault);

  // On mount: read localStorage, override if found
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
      }
    } catch { /* localStorage unavailable */ }
  }, []);

  // On route change: apply route-specific default if no stored preference
  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        setTheme(routeDefault);
      }
    } catch { /* localStorage unavailable */ }
  }, [routeDefault]);

  // Sync dark class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* localStorage unavailable */ }
      return next;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
