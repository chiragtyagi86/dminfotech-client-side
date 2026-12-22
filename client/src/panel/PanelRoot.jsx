import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import { ThemeContext } from "./context";
import FeedbackProvider from "./FeedbackProvider";
import "./styles/tokens.css";
import "./styles/components.css";
import "./styles/shell.css";
import "./styles/views.css";

const STORAGE_KEY = "dm-panel-theme";

function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage can be blocked; fall through to the system preference.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Shared root for both panels and their login pages. All panel CSS lives under it. */
export default function PanelRoot() {
  const [theme, setTheme] = useState(initialTheme);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
  }, [theme]);

  // The page behind the panel must match, or overscroll shows the public site background.
  useEffect(() => {
    const { background } = document.body.style;
    document.body.style.background = theme === "dark" ? "#0e0e11" : "#ffffff";
    return () => {
      document.body.style.background = background;
    };
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>
      <div className="dm-panel" data-theme={theme}>
        <FeedbackProvider>
          <Outlet />
        </FeedbackProvider>
      </div>
    </ThemeContext.Provider>
  );
}
