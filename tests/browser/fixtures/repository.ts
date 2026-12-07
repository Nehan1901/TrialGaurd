// Bundled and injected by Playwright only. Nothing in the app imports this entry point.
import { execute } from "../../../src/application/commands";
import type { Command, Environment, LocalRepository } from "../../../src/application/contracts";
import { openLocalRepository } from "../../../src/adapters/indexeddb/repository";
import { databaseNames, openDatabase, type Namespace } from "../../../src/adapters/indexeddb/database";
import { id, instant, zone } from "../../../src/domain/values";
import { DomainError } from "../../../src/domain/errors";

const env: Environment = { now: () => instant.parse("2026-07-01T00:00:00Z"), nextId: () => id.parse(crypto.randomUUID()), comparisonZone: zone.parse("UTC") };
let repo: LocalRepository;
let notified = false;
const harness = {
  dbName: databaseNames.personal,
  open: async (namespace: Namespace = "personal") => {
    repo?.close();
    repo = await openLocalRepository(namespace, () => { notified = true; });
    return repo.read();
  },
  read: () => repo.read(),
  run: (command: Command) => execute(repo, command, env),
  runWithId: (command: Command, key: string) => execute(repo, command, { ...env, nextId: () => id.parse(key) }),
  close: () => repo.close(),
  notified: () => notified,
  async recovery(operation: () => Promise<unknown>) {
    try { await operation(); return "success"; }
    catch (error) { if (error instanceof DomainError) return error.recovery; throw error; }
  },
  // Hypothetical next schema exercises the actual open/blocked/abort protocol.
  // Production always requests v1.
  async upgrade(fail = false) {
    const db = await openDatabase(databaseNames.personal, 2, (db, tx) => {
      db.createObjectStore("testUpgrade");
      if (fail) tx.abort();
    });
    db.close();
  },
  async raw() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(databaseNames.personal);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  },
  async alter(store: string, change: (target: IDBObjectStore) => void) {
    const db = await harness.raw();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        change(tx.objectStore(store));
      });
    } finally { db.close(); }
  },
};
declare global { interface Window { tgRepository: typeof harness } }
window.tgRepository = harness;
