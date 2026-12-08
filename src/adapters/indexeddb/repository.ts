import { reconcileDue } from "../../application/commands";
import { checkpoint,recordKeys } from "../../local/portable";
import type { Aggregate, Change, Decision, Environment, LocalRepository, LocalSnapshot, Snapshot } from "../../application/contracts";
import { DomainError, expectRevision, validate } from "../../domain/errors";
import { defaultSettings, settingsSchema } from "../../domain/preferences";
import type { Id } from "../../domain/values";
import { databaseNames, initialize, openDatabase, singleton, storageFailure, StorageError, stores,
  verifySchema, version, type Namespace } from "./database";
import { decodeSnapshot, validateRecord, type Rows } from "./records";

function transaction<T>(db: IDBDatabase, mode: IDBTransactionMode, work: (tx: IDBTransaction, snapshot: LocalSnapshot) => T): Promise<T> {
  return new Promise((resolve, reject) => {
    let tx: IDBTransaction;
    try { tx = db.transaction([...stores], mode); }
    catch (error) { reject(storageFailure(error)); return; }
    let result: T;
    let failure: DomainError | undefined;
    tx.oncomplete = () => resolve(result);
    tx.onerror = event => {
      // Pending requests can emit AbortError after the transaction has already failed.
      const cause = (event.target as IDBRequest).error;
      if (cause && cause.name !== "AbortError") failure ??= storageFailure(cause);
    };
    tx.onabort = () => reject(failure ?? storageFailure(tx.error));
    const rows = {} as Rows;
    let remaining = stores.length + 2;
    function abort(error: unknown) {
      failure = storageFailure(error);
      tx.abort();
    }
    function ready() {
      if (--remaining !== 0) return;
      try { result = work(tx, decodeSnapshot(rows)); }
      catch (error) { abort(error); }
    }
    // Run the decision directly in the last request's success callback, while the write lock is active.
    try {
      for (const name of stores) {
        const store = tx.objectStore(name);
        if (name === "meta" || name === "userPreferences") {
          const count = store.count();
          count.onsuccess = () => {
            if (count.result !== 1) abort(new StorageError("review_local_data"));
            else ready();
          };
          const request = store.get(singleton);
          request.onsuccess = () => { rows[name] = [request.result]; ready(); };
        } else {
          const request = store.getAll();
          request.onsuccess = () => { rows[name] = request.result; ready(); };
        }
      }
    } catch (error) { abort(error); }
  });
}

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function requireChange(valid: unknown): asserts valid {
  if (!valid) throw new DomainError("invalid_input", "change");
}
function cycles(record: Aggregate) { return [...record.closed, record.current]; }

function putRecord(tx: IDBTransaction, before: Aggregate | undefined, next: Aggregate, restoring = false) {
  const sub = next.subscription;
  requireChange(restoring && !before || sub.revision === (before?.subscription.revision ?? 0) + 1);
  const subscriptions = tx.objectStore("subscriptions");
  if (before) subscriptions.put(sub);
  else subscriptions.add(sub);

  const occurrences = tx.objectStore("renewalOccurrences");
  const oldCycles = new Map(before && cycles(before).map(o => [o.id, o]));
  for (const o of cycles(next)) {
    const old = oldCycles.get(o.id);
    oldCycles.delete(o.id);
    if (old && equal(old, o)) continue;
    const { sequence, ...fields } = o;
    const row = { ...fields, sequenceNo: sequence };
    if (old) {
      requireChange(old.disposition === "current" && old.sequence === o.sequence);
      occurrences.put(row);
    } else occurrences.add(row);
  }
  requireChange(oldCycles.size === 0);

  const events = tx.objectStore("subscriptionEvents");
  const retained = before?.events ?? [];
  requireChange(next.events.length >= retained.length);
  next.events.forEach((e, position) => {
    if (position < retained.length) { requireChange(equal(retained[position], e)); return; }
    requireChange(restoring || e.revision === sub.revision);
    const { revision, ...fields } = e;
    events.add({ ...fields, atRevision: revision, position });
  });

  const reminders = tx.objectStore("reminders");
  const oldSlots = new Map(before?.reminders.map(r => [r.id, r]));
  for (const r of next.reminders) {
    const old = oldSlots.get(r.id);
    oldSlots.delete(r.id);
    if (!old) reminders.add(r);
    else if (!equal(old, r)) {
      requireChange(old.occurrenceId === r.occurrenceId && old.slot === r.slot &&
        r.planRevision >= old.planRevision && r.planRevision <= old.planRevision + 1);
      reminders.put(r);
    }
  }
  requireChange(oldSlots.size === 0);
}

function persist(tx: IDBTransaction, snapshot: LocalSnapshot, change: Change) {
  if (change.kind === "none") return;
  if (change.kind === "settings") {
    expectRevision(snapshot.settings.revision, change.expectedRevision);
    const settings = validate(settingsSchema, change.settings);
    requireChange(settings.revision === snapshot.settings.revision + 1);
    tx.objectStore("userPreferences").put(settings, singleton);
    return;
  }
  const key: Id = change.kind === "put" ? change.record.subscription.id : change.id;
  const before = snapshot.records.find(r => r.subscription.id === key);
  if (change.expectedRevision === null) {
    if (before) throw new DomainError("command_conflict", "id");
  } else {
    if (!before) throw new DomainError("not_found");
    expectRevision(before.subscription.revision, change.expectedRevision);
  }
  if (change.kind === "put") {
    putRecord(tx, before, validateRecord(change.record));
  } else if (before) {
    tx.objectStore("subscriptions").delete(key);
    for (const o of cycles(before)) tx.objectStore("renewalOccurrences").delete(o.id);
    for (const e of before.events) tx.objectStore("subscriptionEvents").delete(e.id);
    for (const r of before.reminders) tx.objectStore("reminders").delete(r.id);
  }
}

export async function openLocalRepository(namespace: Namespace, onVersionChange?: () => void): Promise<LocalRepository> {
  if (namespace !== "personal" && namespace !== "demo") throw new DomainError("invalid_input", "namespace");
  const db = await openDatabase(databaseNames[namespace], version, initialize);
  return connect(db, onVersionChange);
}

// Only the demo database can be initialized or reset with fixtures. Reset rewrites
// the entire demo in one transaction and uses fresh IDs to fence stale record edits.
export async function openDemoRepository(seed: (settings: Snapshot["settings"]) => Aggregate[], reset: boolean, onVersionChange: () => void) {
  let created = false;
  const db = await openDatabase(databaseNames.demo, version, (db, tx, oldVersion) => {
    initialize(db, tx, oldVersion);
    for (const record of seed(defaultSettings())) putRecord(tx, undefined, validateRecord(record));
    created = true;
  });
  const repo = connect(db, onVersionChange);
  if (reset && !created) {
    try {
      await transaction(db, "readwrite", (tx, snapshot) => {
        for (const name of ["subscriptions", "renewalOccurrences", "subscriptionEvents", "reminders"]) tx.objectStore(name).clear();
        const settings = validate(settingsSchema, { ...defaultSettings(), revision: snapshot.settings.revision + 1 });
        tx.objectStore("userPreferences").put(settings, singleton);
        for (const record of seed(settings)) putRecord(tx, undefined, validateRecord(record));
      });
    } catch (error) { repo.close(); throw error; }
  }
  return repo;
}

function connect(db: IDBDatabase, onVersionChange?: () => void): LocalRepository {
  let closed = false;
  function close() { closed = true; db.close(); }
  db.onversionchange = () => { close(); onVersionChange?.(); };
  db.onclose = () => { closed = true; };
  try { verifySchema(db); }
  catch (error) { close(); throw storageFailure(error); }
  function checkOpen() { if (closed) throw new StorageError("reload_app"); }
  return {
    close,
    async read() {
      checkOpen();
      return transaction(db, "readonly", (_tx, snapshot) => snapshot);
    },
    async transact(decide: (snapshot: Snapshot) => Decision) {
      checkOpen();
      return transaction(db, "readwrite", (tx, snapshot) => {
        // Retain independent before-images for revision, append-only and ownership checks.
        const { change, outcome } = decide(structuredClone(snapshot));
        persist(tx, snapshot, change);
        return outcome;
      });
    },
  };
}

// Personal maintenance always checks the destination again inside the write lock.
export async function maintainPersonal(expected: string, operation:
  {kind:"clear"} | {kind:"restore"; records: Aggregate[]; preferences?: Snapshot["settings"]}, env: Environment) {
  const db = await openDatabase(databaseNames.personal, version, initialize);
  try {
    verifySchema(db);
    await transaction(db,"readwrite",(tx, snapshot)=>{
      if (checkpoint(snapshot)!==expected) throw new DomainError("revision_conflict");
      if (operation.kind==="clear") {
        for (const store of stores) tx.objectStore(store).clear();
        tx.objectStore("meta").add({datasetId:crypto.randomUUID()},singleton);
        tx.objectStore("userPreferences").add({...defaultSettings(),revision:snapshot.settings.revision+1},singleton);
      } else {
        const keys = new Set(snapshot.records.flatMap(recordKeys));
        for (const candidate of operation.records) {
          const record = validateRecord(candidate);
          for (const key of recordKeys(record)) {
            if (keys.has(key)) throw new DomainError("command_conflict");
            keys.add(key);
          }
          putRecord(tx,undefined,record,true);
          const due = reconcileDue({settings:snapshot.settings,records:[record]},record.subscription.id,env);
          if(due.change.kind==="put") putRecord(tx,record,validateRecord(due.change.record));
        }
        if (operation.preferences) tx.objectStore("userPreferences").put(validate(settingsSchema,{
          ...operation.preferences,revision:snapshot.settings.revision+1}),singleton);
      }
    });
  } finally { db.close(); }
}
