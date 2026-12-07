"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import styles from "./index.module.css";

const themes = ["System", "Light", "Dark"] as const;
type Theme = (typeof themes)[number];

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
  theme: "System",
  setTheme: () => undefined,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("System");

  useEffect(() => {
    if (theme === "System") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme.toLowerCase());
    }
  }, [theme]);

  return <ThemeContext value={{ theme, setTheme }}>{children}</ThemeContext>;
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
      <p className={styles.meta} id="theme-note">This choice lasts until you reload or close the page.</p>
    </fieldset>
  );
}
