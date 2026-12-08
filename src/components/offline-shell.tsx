"use client";
import { useEffect, useState } from "react";

function registerShell() {
  return navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
}

export function OfflineShell() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void registerShell().catch(() => { /* Settings provides the recovery message. */ });
    }
  }, []);
  return null;
}

export function OfflineStatus() {
  const [status, setStatus] = useState("Offline availability depends on browser support and the production app.");
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let mounted = true;
    let registration: ServiceWorkerRegistration | undefined;
    let worker: ServiceWorker | null = null;
    function update() {
      if (!mounted || !registration) return;
      if (registration.waiting) setStatus("Update ready. Close all TrialGuard tabs and reopen to use it.");
      else if (registration.active) setStatus("Ready for offline use in this browser.");
      else if (worker?.state === "redundant") setStatus("Offline setup was interrupted. Reopen while online to try again.");
      else setStatus("Preparing offline files. Stay online until ready.");
    }
    function watch() {
      worker?.removeEventListener("statechange", update);
      worker = registration?.installing ?? null;
      worker?.addEventListener("statechange", update);
      update();
    }
    void registerShell().then(result => {
      if (!mounted) return;
      registration = result;
      registration.addEventListener("updatefound", watch);
      watch();
      void navigator.serviceWorker.ready.then(update);
    }).catch(() => {
      if (mounted) setStatus("Offline files are unavailable. Reopen while online to try again.");
    });
    return () => {
      mounted = false;
      registration?.removeEventListener("updatefound", watch);
      worker?.removeEventListener("statechange", update);
    };
  }, []);
  return <p role="note">{status}</p>;
}
