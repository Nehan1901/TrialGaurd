import { z } from "zod";
import { DomainError } from "./errors";
import { reviewedFacts } from "./occurrences";
import type { Subscription } from "./subscriptions";
import { active, civilDate, id, type Instant } from "./values";

export const archiveDisclosure = "TrialGuard reminders will stop. Archiving does not cancel your subscription. The provider may still charge you.";
export const cancellation = z.strictObject({ kind: z.literal("recordCancellation"), confirmed: z.literal(true), accessEndDate: civilDate.nullable().optional() });
export const lifecycleChange = z.strictObject({ kind: z.literal("setLifecycle"),
  reason: z.enum(["resolve", "expire", "reactivate", "correct"]),
  targetLife: z.enum(["unknown", "active_trial", "active_paid", "expired"]),
  reviewedOccurrence: z.strictObject({ currentOccurrenceId: id, facts: reviewedFacts }).optional() });
export const archive = z.strictObject({ kind: z.literal("archive"), disclosureAccepted: z.literal(true).optional() });
export const restore = z.strictObject({ kind: z.literal("restore") });
type Action = z.output<typeof cancellation | typeof lifecycleChange | typeof archive | typeof restore>;
export function transition(record: Subscription, action: Action, at: Instant): Subscription {
  const before = record.lifecycle;
  switch (action.kind) {
    case "recordCancellation":
      if (before !== "cancelled") return { ...record, lifecycle: "cancelled", accessEndDate: action.accessEndDate ?? null };
      break;
    case "setLifecycle": {
      const target = action.targetLife;
      const valid = action.reason === "correct" || (action.reason === "resolve" && before === "unknown")
        || (action.reason === "expire" && active(before) && target === "expired")
        || (action.reason === "reactivate" && (before === "cancelled" || before === "expired") && active(target));
      const reopening = active(target) && (before === "cancelled" || before === "expired");
      if (valid && before !== target && (!reopening || action.reviewedOccurrence))
        return { ...record, lifecycle: target, accessEndDate: null };
      break;
    }
    case "archive":
      if (!record.archivedAt && (!(active(before) || before === "unknown") || action.disclosureAccepted))
        return { ...record, archivedAt: at };
      break;
    case "restore":
      if (record.archivedAt) return { ...record, archivedAt: null };
      break;
  }
  throw new DomainError("invalid_transition", "action");
}
