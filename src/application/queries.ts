import { z } from "zod";
import { calculateDeadline } from "../domain/deadlines";
import { DomainError, validate } from "../domain/errors";
import { summarizeRisk, windowDays } from "../domain/money";
import { planReminders } from "../domain/reminders";
import { id, zone, type Instant } from "../domain/values";
import type { Aggregate, Snapshot } from "./contracts";

export function getSubscription(snapshot: Snapshot, recordId: string) {
  const key = validate(id, recordId, "id");
  const record = snapshot.records.find(r => r.subscription.id === key);
  if (!record) throw new DomainError("not_found");
  return record;
}
export function getReminderPlan(record: Aggregate, now: Instant) {
  const deadline = calculateDeadline(record.current, record.subscription.bufferHours);
  const { slots, attention } = planReminders(record, record.events, deadline, now);
  return { deadline, proposedSlots: slots, slots: record.reminders.filter(r => r.occurrenceId === record.current.id), attention, scheduling: "local_plan_only" as const };
}
const listFilter = z.strictObject({ archive: z.enum(["active", "archived", "all"]).default("active"),
  cursor: id.optional(), limit: z.int().min(1).max(100).default(50) });
export function listSubscriptions(snapshot: Snapshot, input: z.input<typeof listFilter> = {}) {
  const filter = validate(listFilter, input);
  const rows = snapshot.records.map(r => r.subscription)
    .filter(s => (!filter.cursor || s.id > filter.cursor) && (filter.archive === "all" || !!s.archivedAt === (filter.archive === "archived")))
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const page = rows.slice(0, filter.limit);
  return { records: page, nextCursor: rows.length > page.length ? page.at(-1)!.id : null };
}
const dashboardQuery = z.strictObject({ zone: zone.optional(), days: windowDays.optional() });
export function getDashboard(snapshot: Snapshot, now: Instant, input: z.input<typeof dashboardQuery> = {}) {
  const query = validate(dashboardQuery, input);
  const reportingZone = query.zone ?? snapshot.settings.displayZone;
  if (!reportingZone) throw new DomainError("date_needs_review", "zone");
  const urgency = snapshot.records.filter(r => !r.subscription.archivedAt).map(record => {
    const { deadline, attention } = getReminderPlan(record, now);
    return { id: record.subscription.id, intent: record.subscription.intent, attention, actionAt: deadline.actionAt };
  }).filter(row => row.attention !== "inactive");
  const { risk, commitment, ...summary } = summarizeRisk(snapshot.records, now, reportingZone, query.days);
  return { ...summary, risk: risk.amounts, commitment: commitment.amounts,
    unknownPriceCount: { risk: risk.unknownPriceCount, commitment: commitment.unknownPriceCount }, urgency };
}
