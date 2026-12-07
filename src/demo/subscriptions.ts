export const demoZone = "America/Los_Angeles";
export const demoDate = "Wednesday, December 2, 2026";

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
};

const fixtureDate = (day: number, time = "12:00") =>
  `2026-12-${String(day).padStart(2, "0")}T${time}:00-08:00`;

export const weeklyAmounts = {
  knownRisk: "USD 36.00",
  unresolved: "1 trial",
  planned: "EUR 8.00",
};

const sampleRecords: Subscription[] = [
  {
    id: "fieldnotes",
    name: "Fieldnotes Studio",
    category: "Creative tools",
    kind: "Free trial",
    price: "USD 12.00",
    cadence: "Monthly",
    intent: "Decide before renewal",
    action: fixtureDate(3),
    cutoff: fixtureDate(4, "17:00"),
    renewal: fixtureDate(5),
    decision: "Decide by",
    actionBasis: "48 hours before renewal",
  },
  {
    id: "northstar",
    name: "Northstar Documentary Library and International Festival Archive",
    category: "Film",
    kind: "Subscription",
    price: "USD 24.00",
    cadence: "Monthly",
    intent: "Cancel before renewal",
    action: fixtureDate(3, "16:00"),
    cutoff: fixtureDate(3, "16:00"),
    renewal: fixtureDate(6),
    decision: "Cancel by",
    actionBasis: "Provider cutoff",
  },
  {
    id: "orbit",
    name: "Orbit Reader",
    category: "Reading",
    kind: "Free trial",
    price: null,
    cadence: "Monthly",
    intent: "Cancel before renewal",
    action: fixtureDate(5),
    cutoff: null,
    renewal: fixtureDate(7),
    decision: "Cancel by",
    actionBasis: "48 hours before renewal",
  },
  {
    id: "common",
    name: "Common Radio",
    category: "Audio",
    kind: "Subscription",
    price: "EUR 8.00",
    cadence: "Monthly",
    intent: "Continue subscription",
    action: fixtureDate(6),
    cutoff: null,
    renewal: fixtureDate(8),
    actionBasis: "48 hours before renewal",
  },
  {
    id: "juniper",
    name: "Juniper Mail",
    category: "Productivity",
    kind: "Subscription",
    price: "USD 0.00",
    cadence: null,
    intent: "Decide before renewal",
    action: null,
    cutoff: null,
    renewal: null,
  },
];

const laterRecords: [string, string, string, string, number][] = [
  ["papertrail", "Papertrail Journal", "Writing", "USD 6.00", 11],
  ["timberline", "Timberline Maps", "Travel", "USD 14.00", 12],
  ["chord", "Chord Room", "Audio", "GBP 8.00", 13],
  ["sundial", "Sundial Courses", "Learning", "USD 32.00", 14],
  ["reservoir", "Reservoir Backup", "Storage", "EUR 5.00", 15],
  ["kiln", "Kiln Workshop", "Creative tools", "USD 17.00", 16],
  ["marigold", "Marigold Gazette", "Reading", "USD 9.00", 17],
  ["waypoint", "Waypoint Studio", "Productivity", "USD 10.00", 18],
  ["moonrise", "Moonrise Cinema", "Film", "EUR 11.00", 19],
  ["octave", "Octave Archive", "Audio", "GBP 4.00", 20],
  ["foxtail", "Foxtail Recipes", "Cooking", "USD 7.00", 21],
  ["acorn", "Acorn Language Lab", "Learning", "USD 16.00", 22],
  ["lakehouse", "Lakehouse Storage", "Storage", "USD 3.00", 23],
  ["moss", "Moss Type Foundry", "Creative tools", "EUR 13.00", 24],
  ["cornerstone", "Cornerstone Fitness", "Wellness", "USD 22.00", 25],
  ["slate", "Slate Focus", "Productivity", "USD 9.00", 26],
  ["shoal", "Shoal Sketchbook", "Creative tools", "GBP 6.00", 27],
  ["teahouse", "Teahouse Dispatch", "Reading", "USD 5.00", 28],
  ["atlas", "Atlas Language Exchange", "Learning", "EUR 15.00", 29],
];

export const subscriptions: Subscription[] = [
  ...sampleRecords,
  ...laterRecords.map(([id, name, category, price, day]): Subscription => ({
    id,
    name,
    category,
    kind: "Subscription",
    price,
    cadence: "Monthly",
    intent: "Continue subscription",
    action: fixtureDate(day - 2),
    cutoff: null,
    renewal: fixtureDate(day),
    actionBasis: "48 hours before renewal",
  })),
];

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

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: demoZone,
  weekday: "short",
  month: "short",
  day: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: demoZone,
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export function displayDate(value: string) {
  const instant = new Date(value);
  return { day: dayFormat.format(instant), time: timeFormat.format(instant) };
}
