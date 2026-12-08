import { calculateDeadline } from "../domain/deadlines";
import { findMatches } from "../domain/duplicates";
import { DomainError, expectRevision, validate } from "../domain/errors";
import { occurrenceHistory, type HistoryChange, type HistoryEvent } from "../domain/history";
import { transition } from "../domain/lifecycle";
import { advance, correctCurrent } from "../domain/occurrences";
import { updateSettings } from "../domain/preferences";
import { planReminders, reconcileSlots } from "../domain/reminders";
import { applyPatch, createRecord } from "../domain/subscriptions";
import { active, compare, revision, type Id, type Instant } from "../domain/values";
import { commandSchema, type Aggregate, type Command, type Decision, type Environment, type Outcome,
  type Repository, type Result, type Saved, type Snapshot, type ValidCommand } from "./contracts";

function saved(record: Aggregate): Saved {
  return { id: record.subscription.id, revision: record.subscription.revision, currentOccurrenceId: record.current.id, scheduling: "local_plan_only" };
}
type Mutation = Exclude<ValidCommand, { type: "updatePreferences" }>;
type Edit = Exclude<Mutation, { type: "createSubscription" | "deleteSubscription" }>;
function receipt(snapshot: Snapshot, command: Mutation): Decision | undefined {
  for (const record of snapshot.records) {
    const event = record.events.find(e => e.id === command.commandId);
    if (!event) continue;
    // Replay only when every request fact can be verified from the receipt.
    if (record.subscription.id === command.id && command.type === "subscriptionAction" &&
        command.expectedRevision === event.revision - 1 && command.action.kind === "recordCancellation" &&
        event.action === "cancel_confirmed" && event.accessEndDate === (command.action.accessEndDate ?? null))
      return { change: { kind: "none" }, outcome: { ...saved(record), revision: event.revision, currentOccurrenceId: event.occurrenceId } };
    if (record.subscription.id === command.id && command.type === "occurrenceAction" && command.occurrenceId === event.occurrenceId
      && command.expectedRevision === event.revision - 1) {
      const a = command.action;
      if ((a.kind === "acknowledge" && event.action === "acknowledged" && event.seenRevision === a.seenRevision && event.slot === a.slot)
        || (a.kind === "snooze" && event.action === "snoozed" && event.slot === a.slot && event.until === a.until))
        return { change: { kind: "none" }, outcome: { ...saved(record), revision: event.revision, currentOccurrenceId: event.occurrenceId } };
    }
    throw new DomainError("command_conflict", "commandId", event.revision);
  }
}

function edit(record: Aggregate, cmd: Edit, at: Instant, snapshot: Snapshot) {
  let { subscription, current, closed } = record;
  const before = calculateDeadline(current, subscription.bufferHours);
  const changes: HistoryChange[] = [];
  if (cmd.type === "updateSubscription") {
    if (cmd.patch) subscription = applyPatch(subscription, cmd.patch);
    if (cmd.correction) current = correctCurrent(current, cmd.correction.currentOccurrenceId, cmd.correction.facts, "manual");
    if (cmd.patch) changes.push({ action: "edited" });
  } else if (cmd.type === "subscriptionAction") {
    const action = cmd.action;
    if (action.kind === "advance") {
      if (!active(subscription.lifecycle) || (subscription.lifecycle === "active_trial" && !action.confirmPaid))
        throw new DomainError("invalid_transition", "advance");
      if (hasOccurrence(snapshot, action.nextOccurrenceId)) throw new DomainError("command_conflict", "nextOccurrenceId");
      const cycle = advance(current, action.currentOccurrenceId, action.nextOccurrenceId, action.next,
        subscription.anchor, subscription.cadence, "manual");
      closed = [...closed, cycle.previous];
      current = cycle.current;
      changes.push({ action: "advanced", previousLife: subscription.lifecycle, resultingLife: "active_paid", previousOccurrenceId: cycle.previous.id });
      subscription = { ...subscription, lifecycle: "active_paid" };
    } else {
      subscription = transition(subscription, action, at);
      if (action.kind === "setLifecycle" && action.reviewedOccurrence) {
        const { currentOccurrenceId, facts } = action.reviewedOccurrence;
        current = correctCurrent(current, currentOccurrenceId, facts, "manual");
      }
      if (action.kind === "archive" || action.kind === "restore") changes.push({ action: action.kind === "archive" ? "archived" : "restored" });
      else if (action.kind === "recordCancellation") changes.push({ action: "cancel_confirmed", accessEndDate: subscription.accessEndDate,
        previousLife: record.subscription.lifecycle, resultingLife: "cancelled" });
      else changes.push({ action: "lifecycle",
        previousLife: record.subscription.lifecycle, resultingLife: subscription.lifecycle });
    }
  } else {
    if (current.id !== cmd.occurrenceId) throw new DomainError("invalid_transition", "occurrenceId");
    const action = cmd.action;
    const plan = planReminders(record, record.events, before, at);
    const displayed = record.reminders.find(r => r.occurrenceId === current.id && r.slot === action.slot && r.desired === "present");
    if (action.kind === "snooze" && (!before.windowEnd || compare(action.until, at) <= 0 || compare(action.until, before.windowEnd) >= 0))
      throw new DomainError("invalid_input", "until");
    if (!displayed || !before.actionAt || !before.windowEnd || ["inactive", "overdue", "needs_review"].includes(plan.attention))
      throw new DomainError("invalid_transition", "slot");
    if (action.kind === "acknowledge") {
      expectRevision(subscription.revision, action.seenRevision);
      current = { ...current, acknowledgedAt: at, acknowledgedRevision: action.seenRevision };
      changes.push({ action: "acknowledged", seenRevision: action.seenRevision, slot: action.slot, actionAt: before.actionAt, cutoffAt: before.cutoff.at });
    } else {
      changes.push({ action: "snoozed", slot: action.slot, until: action.until });
    }
  }
  const corrected = (cmd.type === "updateSubscription" && cmd.correction) ||
    (cmd.type === "subscriptionAction" && cmd.action.kind === "setLifecycle" && cmd.action.reviewedOccurrence);
  if (corrected || subscription.bufferHours !== record.subscription.bufferHours) {
    const after = calculateDeadline(current, subscription.bufferHours);
    const earlier = (a: Instant | null, b: Instant | null) => !!a && !!b && compare(a, b) < 0;
    const reviewed = occurrenceHistory(record.events, current.id).filter(e => e.action === "acknowledged").at(-1);
    changes.push({ action: "date_corrected", previousActionAt: before.actionAt, actionAt: after.actionAt,
      previousCutoffAt: before.cutoff.at, cutoffAt: after.cutoff.at, windowEnd: after.windowEnd,
      tightened: earlier(after.actionAt, before.actionAt ?? (reviewed?.action === "acknowledged" ? reviewed.actionAt : null))
        || earlier(after.cutoff.at, before.cutoff.at ?? (reviewed?.action === "acknowledged" ? reviewed.cutoffAt : null) ?? before.windowEnd) });
  }
  return { record: { ...record, current, closed, subscription: { ...subscription, revision: validate(revision, subscription.revision + 1) } }, changes };
}
function hasOccurrence(snapshot: Snapshot, id: Id) {
  return snapshot.records.some(r => r.current.id === id || r.closed.some(o => o.id === id));
}
export function decide(snapshot: Snapshot, cmd: ValidCommand, env: Environment): Decision {
  if (cmd.type === "updatePreferences") {
    const settings = updateSettings(snapshot.settings, { expectedRevision: cmd.expectedRevision, patch: cmd.patch });
    return { change: { kind: "settings", settings, expectedRevision: cmd.expectedRevision }, outcome: settings };
  }
  const replay = receipt(snapshot, cmd);
  if (replay) return replay;
  const existing = snapshot.records.find(r => r.subscription.id === cmd.id);
  if (cmd.type !== "createSubscription" && existing) expectRevision(existing.subscription.revision, cmd.expectedRevision);
  if (cmd.type === "deleteSubscription") return existing
    ? { change: { kind: "delete", id: cmd.id, expectedRevision: cmd.expectedRevision }, outcome: { outcome: "deleted", cleanup: "none" } }
    : { change: { kind: "none" }, outcome: { outcome: "absent", cleanup: "unknown" } };
  const at = env.now();
  let record: Aggregate;
  let changes: HistoryChange[];
  if (cmd.type === "createSubscription") {
    if (existing || hasOccurrence(snapshot, cmd.occurrenceId)) throw new DomainError("command_conflict", "id");
    record = { ...createRecord(cmd.draft, cmd.id, cmd.occurrenceId, snapshot.settings, "manual"), closed: [], reminders: [], events: [] };
    changes = [{ action: "created" }];
  } else {
    if (!existing) throw new DomainError("not_found");
    ({ record, changes } = edit(existing, cmd, at, snapshot));
  }
  if ((cmd.type === "createSubscription" || cmd.type === "updateSubscription") && !cmd.duplicateDecision) {
    const matches = findMatches(record, snapshot.records, env.comparisonZone);
    if (matches.length) throw new DomainError("duplicate_warning", undefined, undefined, matches);
  }
  const event = (change: HistoryChange, id: Id): HistoryEvent => ({ ...change, id, at, source: "manual",
    subscriptionId: cmd.id, occurrenceId: record.current.id, revision: record.subscription.revision });
  const events = [...record.events, ...changes.map((change, i) => event(change, i === 0 ? cmd.commandId : env.nextId()))];
  const plan = planReminders(record, events, calculateDeadline(record.current, record.subscription.bufferHours), at);
  if (plan.reserveImmediateAt) events.push(event({ action: "immediate_prompt", slot: "primary" }, env.nextId()));
  record = { ...record, events, reminders: reconcileSlots(record.reminders, record.current.id, plan, () => env.nextId()) };
  return { change: { kind: "put", record, expectedRevision: existing?.subscription.revision ?? null }, outcome: saved(record) };
}

// Invoke under the same write transaction as a user command when checking due local work.
export function reconcileDue(snapshot: Snapshot, id: Id, env: Environment): Decision {
  const existing = snapshot.records.find(r => r.subscription.id === id);
  if (!existing) throw new DomainError("not_found");
  const at = env.now();
  const deadline = calculateDeadline(existing.current, existing.subscription.bufferHours);
  const plan = planReminders(existing, existing.events, deadline, at);
  const reminders = reconcileSlots(existing.reminders, existing.current.id, plan, () => env.nextId());
  if (!plan.reserveImmediateAt && reminders.length === existing.reminders.length && reminders.every((r, i) => r === existing.reminders[i]))
    return { change: { kind: "none" }, outcome: saved(existing) };
  const nextRevision = validate(revision, existing.subscription.revision + 1);
  const events = plan.reserveImmediateAt ? [...existing.events, {
    id: env.nextId(), subscriptionId: id, occurrenceId: existing.current.id, at, revision: nextRevision,
    source: "manual", action: "immediate_prompt", slot: "primary",
  } as const] : existing.events;
  const record = { ...existing, subscription: { ...existing.subscription, revision: nextRevision }, reminders, events };
  return { change: { kind: "put", record, expectedRevision: existing.subscription.revision }, outcome: saved(record) };
}

export async function execute(repository: Repository, command: Command, env: Environment, reviewedDefaultBufferHours?: number): Promise<Result<Outcome>> {
  try {
    const validated = validate(commandSchema, command);
    const value = await repository.transact(snapshot => {
      // A preview using the default is valid only while that default still applies.
      if (validated.type === "createSubscription" && validated.draft.bufferHours === undefined &&
          reviewedDefaultBufferHours !== undefined && reviewedDefaultBufferHours !== snapshot.settings.defaultBufferHours) {
        throw new DomainError("revision_conflict", "defaultBufferHours", snapshot.settings.revision);
      }
      return decide(snapshot, validated, env);
    });
    return { ok: true, value };
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    const { code, field, recovery, currentRevision, matches } = error;
    return { ok: false, error: { code, field, recovery, currentRevision, matches } };
  }
}
