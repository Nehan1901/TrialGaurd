import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "../components/appearance";
import { WorkspaceProvider, Footer, StorageStatus } from "../components/workspace";
import { OfflineShell } from "../components/offline-shell";
import { Navigation } from "../components/navigation";
import styles from "../components/shell.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TrialGuard", template: "%s | TrialGuard" },
  description: "A personal filing system for subscription decisions.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/trialguard.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider><WorkspaceProvider>
          <a className={styles.skip} href="#main-content">Skip to content</a>
          <Navigation /><OfflineShell />
          <main className={styles.main} id="main-content" tabIndex={-1}><StorageStatus />{children}</main>
          <Footer />
        </WorkspaceProvider></ThemeProvider>
      </body>
    </html>
  );
}
