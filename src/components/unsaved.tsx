"use client";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "./index.module.css";
import shell from "./shell.module.css";

// Inspect named values, including hidden picker inputs. Disabling a pending
// fieldset must not change the comparison, and picker search text is transient.
function signature(form: HTMLFormElement) {
  return JSON.stringify(Array.from(form.elements).flatMap(control => {
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement) || !control.name) return [];
    if (control instanceof HTMLInputElement && control.type === "checkbox" && !control.checked) return [];
    return [[control.name, control.value.trim()]];
  }));
}

export function useUnsavedForm(isDirty?: boolean, session = "") {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const baseline = useRef("");
  const dialog = useRef<HTMLDialogElement>(null);
  const safeAction = useRef<HTMLButtonElement>(null);
  const resume = useRef<(() => void) | null>(null);
  const unload = useCallback((e: BeforeUnloadEvent) => {e.preventDefault();e.returnValue = "";}, []);
  const discarded = useRef(false);
  const changed = useCallback(() => !discarded.current && (isDirty ?? (!!form.current && signature(form.current) !== baseline.current)), [isDirty]);
  const accept = useCallback(() => {
    if (form.current) baseline.current = signature(form.current);
    window.removeEventListener("beforeunload",unload);
  }, [unload]);
  useLayoutEffect(() => { discarded.current = false; accept(); }, [accept,session]);
  useEffect(() => {
    const element = form.current;
    if (!element) return;
    const check = () => { if (changed()) window.addEventListener("beforeunload",unload); else window.removeEventListener("beforeunload",unload); };
    check();
    const observer = new MutationObserver(check);
    observer.observe(element, {subtree:true,childList:true,attributes:true,attributeFilter:["value"]});
    element.addEventListener("input",check);
    element.addEventListener("change",check);
    return () => { observer.disconnect(); window.removeEventListener("beforeunload",unload); element.removeEventListener("input",check); element.removeEventListener("change",check); };
  }, [changed,session,unload]);
  const leave = useCallback((next: () => void) => {
    if (!changed()) { next(); return; }
    resume.current = next;
    if (!dialog.current?.open) { dialog.current?.showModal(); safeAction.current?.focus(); }
  }, [changed]);
  useEffect(() => {
    function click(e: MouseEvent) {
      const link = e.target instanceof Element && e.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || !changed() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.hash === "#main-content" || url.href === location.href) return;
      e.preventDefault(); e.stopPropagation();
      leave(() => router.push(url.pathname + url.search + url.hash));
    }
    const nav = window.navigation;
    const traverse = (e: NavigateEvent) => {
      if (e.navigationType !== "traverse" || !e.cancelable || !changed()) return;
      const key = e.destination.key;
      e.preventDefault();
      leave(() => { void nav.traverseTo(key).finished?.catch(() => {}); });
    };
    nav?.addEventListener("navigate", traverse);
    document.addEventListener("click",click,true);
    return () => { nav?.removeEventListener("navigate",traverse); document.removeEventListener("click",click,true); };
  }, [changed, leave, router]);
  const prompt = <dialog ref={dialog} className={styles.discard} aria-labelledby="discard-title" aria-describedby="discard-message"
    onCancel={() => { resume.current = null; }}>
    <h2 id="discard-title">Discard unsaved changes?</h2>
    <p id="discard-message">You have unsaved changes. Leaving this page will discard them.</p>
    <div className={styles.controls}><button className={shell.button} ref={safeAction} onClick={() => {resume.current=null;dialog.current?.close();}}>Keep editing</button>
    <button className={styles.danger} onClick={() => {const next=resume.current;resume.current=null;discarded.current=true;accept();dialog.current?.close();next?.();}}>Discard changes</button></div>
  </dialog>;
  return { bindForm: useCallback((element: HTMLFormElement | null) => { form.current = element; }, []), leave, accept, prompt };
}
