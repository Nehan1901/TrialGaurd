export const intents = [
  "Decide before renewal",
  "Cancel before renewal",
  "Continue subscription",
] as const;

export type Subscription = {
  id: string;
  name: string;
  category: string;
  kind: "Free trial" | "Subscription";
  price: string | null;
  cadence: string | null;
  intent: (typeof intents)[number];
  action: string | null;
  cutoff: string | null;
  renewal: string | null;
  decision?: "Decide by" | "Cancel by";
  actionBasis?: string;
  estimated?: boolean;
};

export function searchSubscriptions(records: readonly Subscription[], query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter((record) => {
    const searchable = `${record.name} ${record.category} ${record.kind}`.toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
}

export function decisionRecords(records: readonly Subscription[]) {
  return records
    .filter((record): record is Subscription & { action: string } => Boolean(record.decision && record.action))
    .sort((first, second) => Date.parse(first.action) - Date.parse(second.action));
}
