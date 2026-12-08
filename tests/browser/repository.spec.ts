import { test, expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { build } from "vite";
import type { Command } from "../../src/application/contracts";
import type { Draft } from "../../src/domain/subscriptions";
import type {} from "./fixtures/repository";

let bundle: string;
test.beforeAll(async () => {
  const output = await build({ configFile: false, logLevel: "error", build: {
    write: false, minify: false, lib: { entry: resolve("tests/browser/fixtures/repository.ts"), name: "repositoryTests", formats: ["iife"] },
  } });
  const result = Array.isArray(output) ? output[0] : output;
  if (!("output" in result) || result.output[0].type !== "chunk") throw new Error("Missing repository test bundle");
  bundle = result.output[0].code;
});
test.beforeEach(async ({ context, page }) => {
  await context.route("**/repository-harness", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Repository test</title>" }));
  await context.addInitScript({ content: bundle });
  await page.goto("/repository-harness");
});
const uuid = (n: number) => "00000000-0000-4000-8000-" + n.toString().padStart(12, "0");
const sub = uuid(1), occ = uuid(2);
const create = (draft: Partial<Draft> = {}): Command => ({
  type: "createSubscription", id: sub, occurrenceId: occ, commandId: uuid(3), draft: {
    name: "Synthetic trial", originType: "trial", lifecycle: "active_trial",
    price: { amount: "99999999999999.123456", currency: "EUR" },
    billing: { precision: "civil_date", original: "2026-07-10", date: "2026-07-10", zone: "Asia/Kolkata" },
    providerCutoff: { precision: "instant", original: "2026-07-09T12:00:00+05:30", zone: "Asia/Kolkata", instant: "2026-07-09T06:30:00Z" }, ...draft,
  },
});
const run = (page: Page, command: Command) => page.evaluate(c => window.tgRepository.run(c), command);
const read = (page: Page) => page.evaluate(() => window.tgRepository.read());
const open = (page: Page) => page.evaluate(() => window.tgRepository.open());
const edit = (key: number, name: string): Command => ({ type: "updateSubscription", id: sub, commandId: uuid(key), expectedRevision: 1, patch: { name } });

test("reloads exact quotes, original evidence, related UUIDs and settings from a consistent dataset", async ({ page }) => {
  const initial = await open(page);
  expect(initial).toMatchObject({ settings: { defaultBufferHours: 48, revision: 1 }, records: [] });
  expect((await run(page, { type: "updatePreferences", expectedRevision: 1, patch: { defaultBufferHours: 24, displayZone: "America/New_York" } })).ok).toBe(true);
  expect((await run(page, create())).ok).toBe(true);
  const before = await read(page);
  expect(before.records[0]).toMatchObject({ subscription: { id: sub, bufferHours: 24, price: { amount: "99999999999999.123456", currency: "EUR" } },
    current: { id: occ, subscriptionId: sub, billing: { precision: "civil_date", date: "2026-07-10", zone: "Asia/Kolkata" },
      providerCutoff: { original: "2026-07-09T12:00:00+05:30", instant: "2026-07-09T06:30:00Z" } } });
  expect(before.records[0].reminders).toHaveLength(3);
  expect(before.records[0].reminders.every(r => r.occurrenceId === occ)).toBe(true);
  await page.reload();
  expect(await open(page)).toEqual(before);
  expect(before.datasetId).toBe(initial.datasetId);
  expect(before.settings.displayZone).toBe("America/New_York");
});

test("initializes all stores and indexes and keeps equal personal and demo IDs isolated", async ({ page }) => {
  const personal = await open(page);
  const schema = await page.evaluate(async () => {
    const db = await window.tgRepository.raw();
    const tx = db.transaction([...db.objectStoreNames]);
    const indexes = [...db.objectStoreNames].map(name => [name, [...tx.objectStore(name).indexNames].map(i => {
      const index = tx.objectStore(name).index(i); return [index.keyPath, index.unique];
    })]);
    db.close();
    return { version: db.version, indexes: Object.fromEntries(indexes) };
  });
  expect(schema).toEqual({ version: 1, indexes: {
    subscriptions: [["nameKey", false]], renewalOccurrences: [[["subscriptionId", "sequenceNo"], true], ["subscriptionId", false]],
    subscriptionEvents: [[["subscriptionId", "atRevision"], false]], reminders: [[["occurrenceId", "slot"], true]],
    userPreferences: [], meta: [],
  } });
  await run(page, create({ name: "Personal", price: { amount: null, currency: "USD" } }));
  const demo = await page.evaluate(() => window.tgRepository.open("demo"));
  expect(demo.datasetId).not.toBe(personal.datasetId);
  expect(demo.records).toEqual([]);
  await run(page, create({ name: "Demo", price: { amount: "0", currency: "USD" } }));
  expect((await read(page)).records[0].subscription.price.amount).toBe("0");
  expect((await open(page)).records[0].subscription).toMatchObject({ id: sub, name: "Personal", price: { amount: null, currency: "USD" } });
});

test("serializes two tabs racing an edit and an advance, preserving one successor", async ({ context, page }) => {
  await open(page);
  const other = await context.newPage();
  await other.goto("/repository-harness");
  await open(other);
  expect((await run(page, create())).ok).toBe(true);
  const edits = await Promise.all([run(page, edit(4, "A")), run(other, edit(5, "B"))]);
  expect(edits.filter(r => r.ok)).toHaveLength(1);
  expect(edits.find(r => !r.ok)).toMatchObject({ error: { code: "revision_conflict", currentRevision: 2 } });
  const advance = (i: number): Command => ({ type: "subscriptionAction", id: sub, expectedRevision: 2, commandId: uuid(i),
    action: { kind: "advance", currentOccurrenceId: occ, nextOccurrenceId: uuid(i + 10), confirmPaid: true, next: { kind: "renewal" } } });
  const advances = await Promise.all([run(page, advance(6)), run(other, advance(7))]);
  expect(advances.filter(r => r.ok)).toHaveLength(1);
  expect(advances.find(r => !r.ok)).toMatchObject({ error: { code: "revision_conflict", currentRevision: 3 } });
  const [record] = (await read(other)).records;
  expect(record.closed).toMatchObject([{ id: occ, disposition: "closed", sequence: 1 }]);
  expect(record.current).toMatchObject({ subscriptionId: sub, sequence: 2, disposition: "current" });
  expect(record.events.filter(e => e.action === "advanced")).toHaveLength(1);
  expect(record.reminders.every(r => r.occurrenceId !== occ || r.desired === "absent")).toBe(true);
  expect(await read(page)).toEqual(await read(other));
});

test("archives, restores, confirms cancellation and removes all child rows on deletion", async ({ page }) => {
  const initial = await open(page);
  await run(page, create());
  const action = (r: number, action: Extract<Command, { type: "subscriptionAction" }>["action"]) =>
    run(page, { type: "subscriptionAction", id: sub, expectedRevision: r, commandId: uuid(r + 10), action });
  expect((await action(1, { kind: "archive", disclosureAccepted: true })).ok).toBe(true);
  expect((await read(page)).records[0].reminders.every(r => r.desired === "absent")).toBe(true);
  expect((await action(2, { kind: "restore" })).ok).toBe(true);
  expect((await read(page)).records[0].reminders.some(r => r.desired === "present")).toBe(true);
  const cancel = { kind: "recordCancellation", confirmed: true, accessEndDate: "2026-07-31" } as const;
  expect((await action(3, cancel)).ok).toBe(true);
  await page.reload();
  const saved = await open(page);
  expect(saved.records[0].subscription).toMatchObject({ lifecycle: "cancelled", accessEndDate: "2026-07-31" });
  expect(await action(3, cancel)).toMatchObject({ ok: true, value: { revision: 4 } });
  expect((await run(page, { type: "deleteSubscription", id: sub, expectedRevision: 4, commandId: uuid(30), confirmed: true })).ok).toBe(true);
  expect(await read(page)).toEqual(initial);
  const counts = await page.evaluate(async () => {
    const db = await window.tgRepository.raw();
    const tx = db.transaction([...db.objectStoreNames]);
    const entries = await Promise.all([...db.objectStoreNames].map(name => new Promise<[string, number]>(resolve => {
      const req = tx.objectStore(name).count(); req.onsuccess = () => resolve([name, req.result]);
    })));
    db.close(); return Object.fromEntries(entries);
  });
  expect(counts).toEqual({ subscriptions: 0, renewalOccurrences: 0, subscriptionEvents: 0, reminders: 0, userPreferences: 1, meta: 1 });
});

test("a late reminder key collision aborts the subscription, occurrence and history writes together", async ({ page }) => {
  await open(page);
  await run(page, create());
  const before = await read(page);
  const duplicateSlot = before.records[0].reminders[0].id;
  const second = { ...create({ name: "Second", intent: "continue_subscription" }), id: uuid(40), occurrenceId: uuid(41), commandId: uuid(42) };
  expect(await page.evaluate(({ command, key }) => window.tgRepository.runWithId(command, key),
    { command: second, key: duplicateSlot })).toMatchObject({ ok: false, error: { code: "command_conflict" } });
  await page.reload();
  expect(await open(page)).toEqual(before);
  expect((await run(page, second)).ok).toBe(true);
});

test("forced transaction abort reports failure and leaves a retryable command", async ({ page }) => {
  const initial = await open(page);
  const result = await page.evaluate(async cmd => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      const request = add.apply(this, args);
      if (this.name === "subscriptions") request.addEventListener("success", () => this.transaction.abort());
      return request;
    };
    try { return await window.tgRepository.run(cmd); }
    finally { IDBObjectStore.prototype.add = add; }
  }, create());
  expect(result).toMatchObject({ ok: false, error: { code: "storage_unavailable", recovery: "retry_transaction" } });
  expect(await read(page)).toEqual(initial);
  expect((await run(page, create())).ok).toBe(true);
});

test("recovers from denied access and an injected quota failure inside a real write transaction", async ({ page }) => {
  expect(await page.evaluate(async () => {
    Object.defineProperty(window, "indexedDB", { configurable: true, get() { throw new DOMException("test", "SecurityError"); } });
    return window.tgRepository.recovery(() => window.tgRepository.open());
  })).toBe("enable_storage");
  await page.reload();
  const initial = await open(page);
  const result = await page.evaluate(async cmd => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "reminders") throw new DOMException("test", "QuotaExceededError");
      return add.apply(this, args);
    };
    try { return await window.tgRepository.run(cmd); }
    finally { IDBObjectStore.prototype.add = add; }
  }, create());
  expect(result).toMatchObject({ ok: false, error: { code: "storage_unavailable", recovery: "free_storage" } });
  expect(await read(page)).toEqual(initial);
  expect((await run(page, create())).ok).toBe(true);
});

test("handles a blocked upgrade across tabs, aborts an abandoned upgrade and preserves data on failed upgrade", async ({ context, page }) => {
  await open(page);
  await run(page, create());
  const before = await read(page);
  const blocker = await page.evaluateHandle(() => window.tgRepository.raw());
  const other = await context.newPage();
  await other.goto("/repository-harness");
  expect(await other.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.upgrade()))).toBe("close_other_tabs");
  expect(await page.evaluate(() => window.tgRepository.notified())).toBe(true);
  expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.read()))).toBe("reload_app");
  await blocker.evaluate(db => db.close());
  expect(await open(page)).toEqual(before);
  expect(await other.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.upgrade(true)))).toBe("retry_transaction");
  expect(await open(page)).toEqual(before);
  await other.evaluate(() => window.tgRepository.upgrade());
  expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.open()))).toBe("update_app");
  expect(await other.evaluate(async () => {
    const db = await window.tgRepository.raw();
    try { return [db.version, db.objectStoreNames.contains("testUpgrade")]; }
    finally { db.close(); }
  })).toEqual([2, true]);
});

test("rejects malformed inputs, corrupt persisted facts, orphan rows and unsupported record versions", async ({ page }) => {
  const initial = await open(page);
  expect(await run(page, create({ price: { amount: "1.0000000", currency: "USD" } }))).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  expect(await read(page)).toEqual(initial);
  await run(page, create());
  const before = await read(page);
  const original = before.records[0].subscription;
  for (const [changes, recovery] of [[{ price: { amount: 0, currency: "USD" } }, "review_local_data"], [{ schemaVersion: 2 }, "update_app"]] as const) {
    await page.evaluate(value => window.tgRepository.alter("subscriptions", store => store.put(value)), { ...original, ...changes });
    expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.read()))).toBe(recovery);
  }
  await page.evaluate(value => window.tgRepository.alter("subscriptions", store => store.put(value)), original);
  expect(await read(page)).toEqual(before);
  await page.evaluate(() => window.tgRepository.alter("subscriptions", store => store.clear()));
  expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.read()))).toBe("review_local_data");
});

test("a malformed v1 database is refused without recreating its stores", async ({ page }) => {
  await page.evaluate(async () => {
    const db = await window.tgRepository.raw(); // Native v1 database with no stores
    db.close();
  });
  expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.open()))).toBe("review_local_data");
  expect(await page.evaluate(async () => {
    const db = await window.tgRepository.raw(); db.close(); return db.objectStoreNames.length;
  })).toBe(0);
});

test("an interrupted first initialization rolls back its stores and can be retried", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const original = Crypto.prototype.randomUUID;
    Crypto.prototype.randomUUID = () => { throw new DOMException("test initialization failure", "AbortError"); };
    try { return await window.tgRepository.recovery(() => window.tgRepository.open()); }
    finally { Crypto.prototype.randomUUID = original; }
  });
  expect(result).toBe("retry_transaction");
  const before = await open(page);
  expect(before.records).toEqual([]);
  expect(before.settings.revision).toBe(1);
  await page.reload();
  expect(await open(page)).toEqual(before);
});

test("missing dataset metadata requires review and never silently creates a replacement identity", async ({ page }) => {
  await open(page);
  await run(page, create());
  await page.evaluate(() => window.tgRepository.alter("meta", store => store.delete("singleton")));
  await page.reload();
  expect(await page.evaluate(() => window.tgRepository.recovery(() => window.tgRepository.open()))).toBe("review_local_data");
  expect(await run(page, edit(4, "Later"))).toMatchObject({ ok: false, error: { code: "storage_unavailable", recovery: "review_local_data" } });
});
