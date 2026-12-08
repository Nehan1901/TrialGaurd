import { getReminderPlan } from "../application/queries";
import type { Aggregate } from "../application/contracts";
import { DomainError, type Recovery } from "../domain/errors";
import type { Instant, Price } from "../domain/values";
import type { Subscription as FileView } from "./file-list";

export const intentLabels = { decide_before_renewal: "Decide before renewal", cancel_before_renewal: "Cancel before renewal", continue_subscription: "Continue subscription" } as const;
export const lifeLabels = { active_trial: "Active trial", active_paid: "Active subscription", unknown: "Status unknown", cancelled: "Cancelled", expired: "Expired" } as const;
export const filePath = (id: string) => "/subscriptions/file#" + id;
export function money(price: Price) {
  if (price.amount === null) return null;
  const [whole, fraction = ""] = price.amount.split(".");
  return price.currency + " " + whole + "." + fraction.padEnd(2, "0");
}
export function displayDate(value: string, timeZone: string) {
  const date = new Date(value);
  return {
    day: date.toLocaleDateString("en-US", { timeZone, weekday: "short", year: "numeric", month: "short", day: "numeric" }),
    time: date.toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short" }),
  };
}
export function fileView(record: Aggregate, now: Instant): FileView {
  const s = record.subscription;
  const { deadline, attention } = getReminderPlan(record, now);
  const cadence = s.cadence;
  return { id: s.id, name: s.name, category: s.archivedAt ? "Archived · " + lifeLabels[s.lifecycle] : lifeLabels[s.lifecycle],
    kind: s.originType === "trial" ? "Free trial" : "Subscription", intent: intentLabels[s.intent], price: money(s.price),
    cadence: cadence ? cadence.count === 1 ? { month: "Monthly", year: "Yearly", week: "Weekly", day: "Daily" }[cadence.unit] : "Every " + cadence.count + " " + cadence.unit + "s" : null,
    action: deadline.actionAt, cutoff: deadline.cutoff.at, renewal: deadline.billing.at,
    decision: !deadline.actionAt || attention === "inactive" || s.intent === "continue_subscription" ? undefined :
      s.intent === "cancel_before_renewal" ? "Cancel by" : "Decide by",
    estimated: deadline.basis === "provider_cutoff" ? deadline.cutoff.estimated : deadline.billing.estimated,
    actionBasis: deadline.basis === "provider_cutoff" ? "Provider cutoff" : deadline.basis === "buffered_billing" ? s.bufferHours + " elapsed hours before billing" : undefined };
}
const messages: Record<Recovery, string> = {
  enable_storage: "Allow site storage in this browser, then retry.", retry_storage: "Local storage is unavailable. Retry when it is available.",
  retry_transaction: "The transaction could not finish. Retry with your draft.", free_storage: "Free some browser storage, then retry.",
  close_other_tabs: "Close the other TrialGuard tabs, then retry opening this file.", reload_app: "The database connection closed. Reopen storage to continue.",
  update_app: "This dataset needs a newer version of TrialGuard.", review_local_data: "The saved dataset needs review before it can be opened.",
  reload_record: "Another tab changed this file. Review the latest version before saving.", correct_field: "Check the value",
  review_precision: "Use up to six decimal places.", review_date: "Review the date and source time zone.", review_action: "Review the current occurrence and action.",
  read_receipt: "This command may already have been applied. Review the saved file.", review_matches: "A similar subscription is already on file.",
  refresh_list: "This file is no longer available.",
};
export function failureText(error: unknown) {
  if (error instanceof DomainError) return messages[error.recovery] + (error.field ? " (" + error.field + ")." : "");
  return "The local operation could not finish. Please retry.";
}
