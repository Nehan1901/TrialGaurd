import { decide } from "./commands";
import { commandSchema, type Aggregate, type Command, type Environment, type Snapshot } from "./contracts";
import { defaultSettings } from "../domain/preferences";
import { id, instant, zone } from "../domain/values";
import type { Draft } from "../domain/subscriptions";

export const uuid = (n: number) => id.parse("00000000-0000-4000-8000-" + n.toString().padStart(12, "0"));
export const timestamp = (value: string) => ({ precision: "instant" as const, original: value, instant: value, zone: null });
export const day = (value: string, zone: string | null = "UTC") => ({ precision: "civil_date" as const, original: value, date: value, zone });
export function fixture() {
  let serial = 100;
  let now = instant.parse("2026-07-01T12:00Z");
  const env: Environment = { now: () => now, comparisonZone: zone.parse("UTC"), nextId: () => uuid(++serial) };
  let snapshot: Snapshot = { records: [], settings: defaultSettings() };
  const run = (input: Command) => {
    const { change, outcome } = decide(snapshot, commandSchema.parse(input), env);
    if (change.kind === "put") snapshot = { ...snapshot, records: [...snapshot.records.filter(r => r.subscription.id !== change.record.subscription.id), change.record] };
    if (change.kind === "settings") snapshot = { ...snapshot, settings: change.settings };
    if (change.kind === "delete") snapshot = { ...snapshot, records: snapshot.records.filter(r => r.subscription.id !== change.id) };
    return outcome;
  };
  const create = (draft: Partial<Draft> = {}, n = 1): Aggregate => {
    run({ type: "createSubscription", commandId: env.nextId(), id: uuid(n), occurrenceId: uuid(50 + n),
      draft: { name: "Sample " + n, originType: "trial", lifecycle: "active_trial", billing: timestamp("2026-07-10T12:00Z"), ...draft } });
    return snapshot.records.find(r => r.subscription.id === uuid(n))!;
  };
  return { env, run, create, snapshot: () => snapshot, record: () => snapshot.records[0],
    time: (value: string) => { now = instant.parse(value); },
    envelope: () => ({ commandId: env.nextId(), id: uuid(1), expectedRevision: snapshot.records[0].subscription.revision }),
  };
}
