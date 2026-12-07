import { DomainError, type StorageRecovery } from "../../domain/errors";
import { defaultSettings } from "../../domain/preferences";

export const databaseNames = { personal: "trialguard-personal", demo: "trialguard-demo" } as const;
export type Namespace = keyof typeof databaseNames;
export const version = 1;
export const singleton = "singleton";
export const stores = ["subscriptions", "renewalOccurrences", "subscriptionEvents", "reminders", "userPreferences", "meta"] as const;
export type Store = typeof stores[number];

export class StorageError extends DomainError {
  constructor(override readonly recovery: StorageRecovery) { super("storage_unavailable"); }
}

export function storageFailure(error: unknown): DomainError {
  if (error instanceof DomainError) return error;
  const name = error instanceof DOMException ? error.name : "";
  switch (name) {
    case "QuotaExceededError": return new StorageError("free_storage");
    case "SecurityError":
    case "NotAllowedError": return new StorageError("enable_storage");
    case "VersionError": return new StorageError("update_app");
    case "ConstraintError": return new DomainError("command_conflict");
    default: return new StorageError("retry_transaction");
  }
}

type Index = [name: string, keyPath: string | string[], unique?: boolean];
const indexes: Record<Store, Index[]> = {
  subscriptions: [["byName", "nameKey"]],
  renewalOccurrences: [["bySubscription", "subscriptionId"], ["bySequence", ["subscriptionId", "sequenceNo"], true]],
  subscriptionEvents: [["byRevision", ["subscriptionId", "atRevision"]]],
  reminders: [["bySlot", ["occurrenceId", "slot"], true]],
  userPreferences: [], meta: [],
};
const keyPath = (name: Store) => name === "userPreferences" || name === "meta" ? null : "id";

export function initialize(db: IDBDatabase, transaction: IDBTransaction, oldVersion: number) {
  if (oldVersion !== 0) throw new StorageError("update_app");
  for (const name of stores) {
    const store = db.createObjectStore(name, { keyPath: keyPath(name) });
    for (const [index, path, unique = false] of indexes[name]) store.createIndex(index, path, { unique });
  }
  transaction.objectStore("meta").add({ datasetId: crypto.randomUUID() }, singleton);
  transaction.objectStore("userPreferences").add(defaultSettings(), singleton);
}

export function verifySchema(db: IDBDatabase) {
  if (db.objectStoreNames.length !== stores.length || !stores.every(name => db.objectStoreNames.contains(name)))
    throw new StorageError("review_local_data");
  const tx = db.transaction(stores);
  for (const name of stores) {
    const store = tx.objectStore(name);
    if (store.keyPath !== keyPath(name) || store.autoIncrement || store.indexNames.length !== indexes[name].length)
      throw new StorageError("review_local_data");
    for (const [index, path, unique = false] of indexes[name]) {
      if (!store.indexNames.contains(index)) throw new StorageError("review_local_data");
      const actual = store.index(index);
      if (JSON.stringify(actual.keyPath) !== JSON.stringify(path) || actual.unique !== unique || actual.multiEntry)
        throw new StorageError("review_local_data");
    }
  }
}

// onblocked cannot cancel an open request. Abort its eventual upgrade so a failed
// caller cannot silently change the database after the other tab finally closes.
export function openDatabase(name: string, targetVersion: number, upgrade: typeof initialize): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      if (!globalThis.indexedDB) throw new StorageError("enable_storage");
      request = indexedDB.open(name, targetVersion);
    } catch (error) { reject(storageFailure(error)); return; }
    let failure: DomainError | undefined;
    request.onblocked = () => {
      failure = new StorageError("close_other_tabs");
      reject(failure);
    };
    request.onupgradeneeded = event => {
      const tx = request.transaction!;
      try {
        if (failure) throw failure;
        upgrade(request.result, tx, event.oldVersion);
        tx.addEventListener("error", event => {
          failure ??= storageFailure((event.target as IDBRequest).error);
        });
      } catch (error) {
        failure = storageFailure(error);
        tx.abort();
      }
    };
    request.onerror = () => reject(failure ?? storageFailure(request.error));
    request.onsuccess = () => {
      if (failure) request.result.close();
      else resolve(request.result);
    };
  });
}
