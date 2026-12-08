import type { Aggregate, Environment, Snapshot } from "../application/contracts";
import { commandSchema } from "../application/contracts";
import { decide } from "../application/commands";
import { intentLabels } from "../local/presentation";
import { demoZone, subscriptions } from "./subscriptions";

export function demoRecords(settings: Snapshot["settings"], env: Environment) {
  const records: Aggregate[] = [];
  const exact = (value: string | null) => value && { precision: "instant", original: value, instant: value, zone: demoZone };
  for (const sample of subscriptions) {
    const [currency, amount] = sample.price?.split(" ") ?? [null, null];
    const trial = sample.kind === "Free trial";
    const command = commandSchema.parse({ type: "createSubscription", id: env.nextId(), occurrenceId: env.nextId(), commandId: env.nextId(),
      draft: { name: sample.name, price: { currency, amount }, originType: trial ? "trial" : "paid", lifecycle: trial ? "active_trial" : "active_paid",
        kind: trial ? "trial_end" : "renewal", intent: Object.entries(intentLabels).find(([, label]) => label === sample.intent)?.[0],
        cadence: sample.cadence ? { count: 1, unit: "month" } : null, billing: exact(sample.renewal), providerCutoff: exact(sample.cutoff) } });
    const { change } = decide({ records, settings }, command, env);
    if (change.kind === "put") records.push(change.record);
  }
  return records;
}
