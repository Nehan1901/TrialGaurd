"use client";

import { Icon } from "./icon";
import { IndexLink as Link } from "./workspace";
import { usePathname } from "next/navigation";
import styles from "./shell.module.css";

const routes = [
  { label: "Overview", path: "/" },
  { label: "Subscriptions", path: "/subscriptions" },
  { label: "Settings", path: "/settings" },
];

export function Navigation() {
  const pathname = usePathname().replace(/^\/demo(?=\/|$)/, "") || "/";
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
            return <Link key={path} href={path} aria-current={current ? "page" : undefined}><span><Icon name={path === "/" ? "overview" : path === "/settings" ? "settings" : "files"}/>{label}</span></Link>;
          })}
        </nav>
      </div>
    </header>
  );
}
