"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { Workspace } from "../local/workspace";
import { failureText } from "../local/presentation";
import type { Command, Outcome, Result } from "../application/contracts";
import { DomainError } from "../domain/errors";
import styles from "./index.module.css";
import shell from "./shell.module.css";

const Context = createContext<Workspace | null>(null);
function BoundWorkspace({ children, demo }: { children: ReactNode; demo: boolean }) {
  const [workspace] = useState(() => new Workspace(demo));
  useEffect(() => workspace.start(), [workspace]);
  return <Context value={workspace}>{children}</Context>;
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const demo = path === "/demo" || path.startsWith("/demo/");
  return <BoundWorkspace key={String(demo)} demo={demo}>{children}</BoundWorkspace>;
}
export function useWorkspace() {
  const workspace = useContext(Context)!;
  const state = useSyncExternalStore(workspace.subscribe, workspace.current, workspace.current);
  return { workspace, ...state };
}
export function IndexLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const workspace = useContext(Context)!;
  return <Link href={workspace.href(href)} {...props} />;
}
export function StorageStatus() {
  const { snapshot, workspace, error, notice } = useWorkspace();
  const pathname = usePathname();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => workspace.announce(""), 6000);
    return () => clearTimeout(timer);
  }, [notice, workspace]);
  return <>{workspace.demo && <p className={styles.mode}>Demo workspace · December 2, 2026 <Link href="/">Return to personal files</Link></p>}
    {error ? <div className={styles.alert} role="alert">{error} <button onClick={() => void workspace.open()}>Reopen storage</button></div>
      : !snapshot && <p className={styles.meta}>Opening local files…</p>}
    {notice && workspace.noticePath === pathname && <p role="status" className={styles.feedback}>{notice} <button title="Dismiss message" aria-label="Dismiss message" onClick={() => workspace.announce("")}>×</button></p>}
    <noscript>Enable JavaScript to open and save local subscriptions.</noscript></>;
}
export function Footer() {
  const { workspace } = useWorkspace();
  return <footer className={shell.footer}><span>{workspace.demo ? "TrialGuard demo" : "TrialGuard · Personal workspace"}</span>
    <Link href={workspace.demo ? "/" : "/demo"}>{workspace.demo ? "Return to personal files" : "Explore demo files"}</Link></footer>;
}

type Issue = Extract<Result<Outcome>, { ok: false }>["error"];
export function useCommand() {
  const { workspace } = useWorkspace();
  const lock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState<Issue | null>(null);
  async function submit(command: Command, success: () => void, reviewedDefaultBufferHours?: number) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setIssue(null);
    try {
      const result = await workspace.run(command, reviewedDefaultBufferHours);
      if (!mounted.current) return;
      if (result.ok) success();
      else setIssue(result.error);
    } catch { if (mounted.current) setIssue({ code: "storage_unavailable", recovery: "retry_storage" }); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }
  return { busy, issue, setIssue, submit };
}
export function issueText(issue: Issue) {
  if (issue.field === "defaultBufferHours" && issue.code === "revision_conflict")
    return "The default safety buffer changed. Preview the record again to review the updated deadline.";
  return failureText(Object.assign(new DomainError(issue.code, issue.field), { recovery: issue.recovery }));
}
