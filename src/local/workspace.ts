import { Temporal } from "@js-temporal/polyfill";
import { execute, reconcileDue } from "../application/commands";
import type { Command, Environment, LocalRepository, LocalSnapshot, Outcome, Result } from "../application/contracts";
import { openLocalRepository, openDemoRepository, maintainPersonal } from "../adapters/indexeddb/repository";
import { getReminderPlan } from "../application/queries";
import { id, instant, zone, type Instant } from "../domain/values";
import { DomainError } from "../domain/errors";
import { failureText } from "./presentation";

export const newId = () => id.parse(crypto.randomUUID());
type State = { snapshot: LocalSnapshot | null; now: Instant | null; error: string; notice: string };
const initial: State = { snapshot: null, now: null, error: "", notice: "" };

export class Workspace {
  private state = initial;
  private listeners = new Set<() => void>();
  private repo?: LocalRepository;
  private channel?: BroadcastChannel;
  private timer?: ReturnType<typeof setTimeout>;
  private generation = 0;
  private sequence = 0;
  private busy = false;
  constructor(readonly demo: boolean) {}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  current = () => this.state;
  private update(patch: Partial<State>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(fn => fn());
  }
  get reportingZone() {
    return this.state.snapshot?.settings.displayZone ?? (this.demo ? "America/Los_Angeles" : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  }
  private get env(): Environment {
    return { now: () => instant.parse(this.demo ? "2026-12-02T12:00:00-08:00" : new Date().toISOString()), nextId: newId, comparisonZone: zone.parse(this.reportingZone) };
  }
  href = (path: string) => this.demo ? "/demo" + (path === "/" ? "" : path) : path;
  start() {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel("trialguard-changes-" + (this.demo ? "demo" : "personal"));
        this.channel.onmessage = () => { void this.refresh(); };
      } catch { /* Focus and timed refreshes still read the local database. */ }
    }
    window.addEventListener("focus", this.refresh);
    window.addEventListener("pageshow", this.refresh);
    document.addEventListener("visibilitychange", this.refresh);
    void this.open();
    return () => {
      ++this.generation;
      this.repo?.close();
      this.repo = undefined;
      this.channel?.close();
      this.channel = undefined;
      clearTimeout(this.timer);
      window.removeEventListener("focus", this.refresh);
      window.removeEventListener("pageshow", this.refresh);
      document.removeEventListener("visibilitychange", this.refresh);
    };
  }
  open = async (reset = false) => {
    const gen = ++this.generation;
    clearTimeout(this.timer);
    this.repo?.close();
    this.repo = undefined;
    try {
      const changed = () => { if (gen === this.generation) this.update({ error: "Database version changed. Reopen storage to continue." }); };
      const repo = this.demo
        ? await openDemoRepository(await this.seedFactory(), reset, changed)
        : await openLocalRepository("personal", changed);
      if (gen !== this.generation) { repo.close(); return; }
      this.repo = repo;
      if (reset) this.notifyTabs();
      await this.refresh();
    } catch (error) { if (gen === this.generation) this.update({ error: failureText(error) }); }
  };
  private async seedFactory() {
    const { demoRecords } = await import("../demo/seed");
    return (settings: LocalSnapshot["settings"]) => demoRecords(settings, this.env);
  }
  private notifyTabs() {
    try { this.channel?.postMessage("changed"); } catch { /* A completed write remains durable when messaging is unavailable. */ }
  }
  refresh = async () => {
    const repo = this.repo;
    if (!repo) return;
    const seq = ++this.sequence;
    try {
      let snapshot = await repo.read();
      if (repo !== this.repo || seq !== this.sequence) return;
      const now = this.env.now();
      const env = { ...this.env, now: () => now };
      let reread = false;
      for (const record of snapshot.records) {
        const key = record.subscription.id;
        const single = { settings: snapshot.settings, records: [record] };
        if (reconcileDue(single, key, env).change.kind === "none") continue;
        // Recheck under the repository write lock. A concurrent tab may already have claimed the slot.
        try {
          await repo.transact(view => reconcileDue(view, key, env));
        } catch (error) {
          if (!(error instanceof DomainError) || error.code !== "not_found") throw error;
        }
        reread = true;
        if (repo !== this.repo || seq !== this.sequence) return;
      }
      if (reread) {
        this.notifyTabs();
        snapshot = await repo.read();
        if (repo !== this.repo || seq !== this.sequence) return;
      }
      this.update({ snapshot, now, error: "" });
      clearTimeout(this.timer);
      if (!this.demo) {
        // Wake at action, billing, cutoff, slot and reporting window boundaries.
        const current = Date.parse(now);
        let delay = 60000;
        for (const r of snapshot.records) {
          const { deadline, proposedSlots } = getReminderPlan(r, now);
          const bill = deadline.billing.at;
          const entries = bill ? [7, 30, 90].map(days => Temporal.Instant.from(bill).toZonedDateTimeISO(this.reportingZone).subtract({ days }).toInstant().toString()) : [];
          for (const at of [...entries, bill, deadline.actionAt, deadline.windowEnd, ...proposedSlots.map(s => s.plannedAt)]) {
            if (at && Date.parse(at) >= current) delay = Math.min(delay, Date.parse(at) - current + 1);
          }
        }
        this.timer = setTimeout(this.refresh, delay);
      }
    } catch (error) { if (repo === this.repo && seq === this.sequence) this.update({ error: failureText(error) }); }
  };
  async run(command: Command, reviewedDefaultBufferHours?: number): Promise<Result<Outcome>> {
    if (!this.repo || this.busy) throw new Error("Repository unavailable");
    this.busy = true;
    try {
      const result = await execute(this.repo, command, this.env, reviewedDefaultBufferHours);
      if (result.ok) this.notifyTabs();
      await this.refresh();
      return result;
    } finally { this.busy = false; }
  }
  async personalSnapshot() {
    if (this.demo || !this.repo) throw new Error("Personal storage unavailable.");
    return this.repo.read();
  }
  async maintain(expected: string, operation: Parameters<typeof maintainPersonal>[1]) {
    if (this.demo || !this.repo) throw new Error("Personal storage unavailable.");
    await maintainPersonal(expected,operation,this.env);
    this.notifyTabs();
    await this.refresh();
  }
  noticePath = "";
  announce = (notice: string, destination = window.location.pathname) => {
    this.noticePath = destination.split("#")[0];
    this.update({ notice });
  };
}
