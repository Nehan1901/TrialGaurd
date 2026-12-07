import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "../components/appearance";
import { Navigation } from "../components/navigation";
import styles from "../components/shell.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TrialGuard", template: "%s | TrialGuard" },
  description: "A personal filing system for subscription decisions.",
  icons: { icon: "/trialguard.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <a className={styles.skip} href="#main-content">Skip to content</a>
          <Navigation />
          <main className={styles.main} id="main-content" tabIndex={-1}>{children}</main>
          <footer className={styles.footer}>
            <span>TrialGuard preview</span>
            <span>Synthetic records · No subscription data is saved</span>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
