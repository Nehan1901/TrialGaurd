"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./shell.module.css";

const routes = [
  { label: "Overview", path: "/" },
  { label: "Subscriptions", path: "/subscriptions" },
  { label: "Settings", path: "/settings" },
];

export function Navigation() {
  const pathname = usePathname();
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.wordmark} translate="no">
          <span className={styles.mark} aria-hidden="true" />
          TrialGuard
        </Link>
        <nav className={styles.tabs} aria-label="Main navigation">
          {routes.map(({ path, label }) => {
            const current = pathname === path || (path !== "/" && pathname.startsWith(`${path}/`));
            return <Link key={path} href={path} aria-current={current ? "page" : undefined}>{label}</Link>;
          })}
        </nav>
        <Link href="/add" className={styles.button} aria-current={pathname === "/add" ? "page" : undefined}>
          <span aria-hidden="true">＋</span> File a subscription
        </Link>
      </div>
    </header>
  );
}
