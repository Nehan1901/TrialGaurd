"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./index.module.css";

const themes = ["System", "Light", "Dark"] as const;
type Theme = (typeof themes)[number];

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
  theme: "System",
  setTheme: () => undefined,
});

function subscribeTheme(fn: () => void) {
  window.addEventListener("storage", fn); window.addEventListener("trialguard-theme", fn);
  return () => { window.removeEventListener("storage", fn); window.removeEventListener("trialguard-theme", fn); };
}
function readTheme(): Theme {
  try { const saved = localStorage.getItem("trialguard.appearance"); return saved === "Light" || saved === "Dark" ? saved : "System"; }
  catch { return "System"; }
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "System" as Theme);
  const [error, setError] = useState("");
  function setTheme(value: Theme) {
    try { localStorage.setItem("trialguard.appearance", value); window.dispatchEvent(new Event("trialguard-theme")); setError(""); }
    catch { setError("This browser could not save the appearance setting."); }
  }

  useEffect(() => {
    if (theme === "System") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme.toLowerCase());
    }
  }, [theme]);

  return <ThemeContext value={{ theme, setTheme }}>{error && <p role="alert">{error}</p>}{children}</ThemeContext>;
}

export function Appearance() {
  const { theme, setTheme } = useContext(ThemeContext);

  return (
    <fieldset className={styles.appearance} aria-describedby="theme-note">
      <legend>Color theme</legend>
      <div className={styles.themeChoices}>
        {themes.map((value) => (
          <label key={value}>
            <input type="radio" name="theme" checked={theme === value} onChange={() => setTheme(value)} />
            {value}
          </label>
        ))}
      </div>
      <p className={styles.meta} id="theme-note">Saved for this browser on this device.</p>
    </fieldset>
  );
}
