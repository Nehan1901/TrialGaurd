"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useUnsavedForm } from "./unsaved";
import { Icon } from "./icon";
import { useRouter } from "next/navigation";
import type { Aggregate, Command } from "../application/contracts";
import { getReminderPlan } from "../application/queries";
import { archiveDisclosure } from "../domain/lifecycle";
import { projectCycle } from "../domain/occurrences";
import { resolveBoundary } from "../domain/deadlines";
import { active, revision, type SlotName } from "../domain/values";
import { newId } from "../local/workspace";
import { lifeLabels } from "../local/presentation";
import { DateLabel, BoundaryLabel, Dossier, PageHeading } from "./files";
import { DatePicker } from "./date-picker";
import { OptionPicker } from "./option-picker";
import { timeZones } from "../demo/form-options";
import { DraftForm } from "./draft-form";
import { IndexLink, useCommand, issueText, useWorkspace } from "./workspace";
import styles from "./index.module.css";
import shell from "./shell.module.css";

function subscribe(fn: () => void) { window.addEventListener("hashchange", fn); return () => window.removeEventListener("hashchange", fn); }
export function FilePage() {
  const key = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
  const { snapshot } = useWorkspace();
  if (!snapshot) return null;
  return <FileContent key={key} record={snapshot.records.find(r => r.subscription.id === key)} />;
}
const activity = { created:"Subscription created", edited:"Subscription updated", archived:"Subscription archived", restored:"Subscription restored", date_corrected:"Deadline updated", advanced:"Billing cycle advanced", cancel_confirmed:"Cancellation recorded", lifecycle:"Status changed", acknowledged:"Billing cycle reviewed", snoozed:"Reminder snoozed", immediate_prompt:"Immediate reminder planned" };
const slotLabel = { primary:"Main reminder", early:"Early reminder", follow_up:"Follow-up reminder" };
type Action = "edit" | "recordCancellation" | "archive" | "restore" | "delete" | "advance" | "snooze" | "acknowledge";
function FileContent({ record }: { record?: Aggregate }) {
  const { workspace, now } = useWorkspace();
  const [selected, setSelected] = useState<{ action: Action; base: Aggregate; slot?: SlotName } | null>(null);
  const { bindForm, accept, leave, prompt } = useUnsavedForm(undefined, (selected?.action ?? "") + (selected?.slot ?? ""));
  const confirmation = useRef<HTMLLegendElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (selected) confirmation.current?.focus();
    else trigger.current?.focus();
  }, [selected]);
  const cmd = useCommand();
  const router = useRouter();
  function cancel() { setSelected(null); cmd.setIssue(null); }
  if (selected?.action === "edit") return <div className={styles.entryLayout}><PageHeading title="Edit subscription" />
    <DraftForm existing={selected.base} onDone={cancel} /></div>;
  if (!record || !now) return <section className={styles.empty}><h1>File unavailable</h1><IndexLink href="/subscriptions">View subscriptions</IndexLink></section>;
  const s = record.subscription;
  const plan = getReminderPlan(record, now);
  const reviewSlot = plan.proposedSlots.find(slot => slot.slot === "primary") ?? plan.proposedSlots[0];
  function choose(action: Action, slot?: SlotName) { if (record) leave(() => { trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; cmd.setIssue(null); setSelected({ action, base: record, slot }); }); }
  let projection;
  if (selected?.action === "advance") {
    const { subscription, current } = selected.base;
    try { projection = resolveBoundary(projectCycle(subscription.anchor, subscription.cadence, revision.parse(current.sequence + 1))); } catch { /* Reviewed facts are available below. */ }
  }
  function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    const data = new FormData(e.currentTarget);
    const { action, base } = selected;
    const common = { id: base.subscription.id, expectedRevision: base.subscription.revision, commandId: newId() };
    let command: Command;
    switch (action) {
      case "delete": command = { ...common, type: "deleteSubscription", confirmed: true }; break;
      case "archive": case "restore": command = { ...common, type: "subscriptionAction", action: action === "archive" ? { kind: action, disclosureAccepted: true } : { kind: action } }; break;
      case "recordCancellation": command = { ...common, type: "subscriptionAction", action: { kind: action, confirmed: true, accessEndDate: String(data.get("accessEnd") || "") || null } }; break;
      case "advance": {
        const date = String(data.get("nextBilling") || "");
        command = { ...common, type: "subscriptionAction", action: { kind: action, currentOccurrenceId: base.current.id, nextOccurrenceId: newId(),
          ...(data.has("confirmPaid") ? { confirmPaid: true } : {}), next: data.has("useProjection") ? "confirmed_projection" :
            { kind: "renewal", billing: date ? { precision: "civil_date", original: date, date, zone: String(data.get("zone") || "") || null } : null } } };
        break;
      }
      case "snooze": case "acknowledge": command = { ...common, type: "occurrenceAction", occurrenceId: base.current.id,
        action: action === "acknowledge" ? { kind: action, seenRevision: base.subscription.revision, slot: selected.slot! } :
        { kind: action, slot: selected.slot!, until: String(data.get("until")).trim() } }; break;
      default: return;
    }
    void cmd.submit(command, () => {
      accept(); cancel(); workspace.announce(action === "delete" ? "Subscription deleted." : action === "advance" ? "Billing cycle advanced." : ({archive:"Subscription archived.",restore:"Subscription restored.",recordCancellation:"Cancellation recorded.",acknowledge:"Billing cycle reviewed.",snooze:"Reminder snoozed."} as const)[action], action === "delete" ? workspace.href("/subscriptions") : window.location.pathname);
      if (action === "delete") router.push(workspace.href("/subscriptions"));
    });
  }
  const labels: Record<Action, string> = { edit: "Edit subscription", recordCancellation: "Record cancellation", archive: "Archive", restore: "Restore",
    delete: "Delete subscription", advance: "Advance billing cycle", snooze: "Snooze reminder", acknowledge: "Review billing cycle" };
  return <div className={styles.detail}>{prompt}<IndexLink href="/subscriptions" className={styles.textLink}>‹ All subscriptions</IndexLink>
    <Dossier aggregate={record} />
    {active(s.lifecycle) && <p className={styles.meta}>Already cancelled with the provider? Record the confirmation here.</p>}
    <div className={styles.controls}>
      {(active(s.lifecycle) || s.lifecycle === "unknown") && <button className={s.intent === "cancel_before_renewal" ? shell.button : styles.secondary} disabled={cmd.busy} onClick={() => choose("recordCancellation")}>Record cancellation</button>}
      <button className={s.intent === "cancel_before_renewal" ? styles.secondary : shell.button} disabled={cmd.busy} onClick={() => choose("edit")}><Icon name="edit"/>Edit subscription</button>
      <details className={styles.more}><summary><Icon name="more"/>More actions</summary><div className={styles.controls}>
        {(active(s.lifecycle) && !s.archivedAt) && <button disabled={cmd.busy} onClick={() => choose("advance")}>Advance billing cycle</button>}
        <button disabled={cmd.busy} onClick={() => choose(s.archivedAt ? "restore" : "archive")}>{s.archivedAt ? "Restore" : "Archive"}</button>
        <button className={styles.danger} disabled={cmd.busy} onClick={() => choose("delete")}><Icon name="trash"/>Delete subscription</button>
      </div></details></div>
    <section className={styles.section}><h2><Icon name="bell"/>Local reminder plan</h2>
      {plan.attention === "acknowledged" ? <p><Icon name="check"/>Billing cycle reviewed</p> : reviewSlot && <button disabled={cmd.busy} onClick={() => choose("acknowledge",reviewSlot.slot)}>Mark billing cycle reviewed</button>}
      {plan.proposedSlots.length ? <ul className={styles.timeline}>{plan.proposedSlots.map(slot => <li key={slot.slot}><strong>{slot.slot === "primary" ? {cancel:"Cancellation reminder",decide:"Decision reminder",renewal_notice:"Renewal reminder"}[slot.purpose] : slotLabel[slot.slot]}</strong><span className={styles.basis}>{slot.snoozeUntil ? "Snoozed until" : "Planned for"} <DateLabel value={slot.plannedAt} />{slot.atCutoff && " · Provider cutoff"}</span>
        <div className={styles.controls}><button disabled={cmd.busy} aria-label={"Snooze reminder for " + slot.slot} onClick={() => choose("snooze",slot.slot)}><Icon name="clock"/>Snooze</button></div></li>)}</ul> : <p>No local reminders planned.</p>}
      <p className={styles.meta}>These are planned times. External reminder delivery is unavailable.</p></section>
    {selected && <form ref={bindForm} key={selected.action + selected.slot} className={styles.entry} onSubmit={confirm}><fieldset disabled={cmd.busy}><legend ref={confirmation} tabIndex={-1}>{labels[selected.action]}</legend>
      {selected.action === "delete" && <p>Delete {s.name}, its occurrences, reminders and history from this workspace?</p>}
      {selected.action === "archive" && <p>{archiveDisclosure}</p>}
      {selected.action === "restore" && <p>Return this file to the directory and recalculate its reminder plan.</p>}
      {selected.action === "recordCancellation" && <><p>Confirm that you have already cancelled with the provider.</p><DatePicker name="accessEnd" label="Access end date" onChange={() => {}} /></>}
      {selected.action === "snooze" && <><label>Snooze until (timestamp with offset)<input name="until" required placeholder="YYYY-MM-DDThh:mmZ" /></label><p>Choose a future time before <DateLabel value={plan.deadline.windowEnd} />.</p></>}
      {selected.action === "acknowledge" && <p>Mark billing cycle {selected.base.current.sequence} as reviewed. Follow-up reminders may still be planned.</p>}
      {selected.action === "advance" && <><p>Close cycle {selected.base.current.sequence} and record the next renewal.</p>
        {projection && <label><input type="checkbox" name="useProjection" /> Use projected billing date · <BoundaryLabel fact={projection} /></label>}
        <DatePicker name="nextBilling" label="Reviewed next billing date" onChange={() => {}} />
        <OptionPicker name="zone" label="Next billing source zone" options={timeZones} searchLabel="Search time zones" onChange={() => {}} />
        {s.lifecycle === "active_trial" && <label><input name="confirmPaid" type="checkbox" required /> I confirm the trial converted to a paid subscription.</label>}</>}
      {cmd.issue && <p role="alert">{issueText(cmd.issue)}</p>}
      <div className={styles.controls}><button className={shell.button} disabled={cmd.issue?.code === "revision_conflict"}>Confirm {labels[selected.action].toLowerCase()}</button>
        <button type="button" onClick={() => leave(cancel)}>{cmd.issue?.code === "revision_conflict" ? "Review latest file" : "Back"}</button></div>
    </fieldset></form>}
    <details className={styles.section}><summary><Icon name="history"/>Activity and billing history</summary><ol>{[...record.closed,record.current].map(o => <li key={o.id}>Billing cycle {o.sequence} · {o.disposition} · {o.billing.precision === "unknown" ? "Billing unknown" : o.billing.original}</li>)}</ol>
      <ul className={styles.timeline}>{[...record.events].reverse().map(e => <li key={e.id}><Icon name={e.action === "acknowledged" || e.action === "cancel_confirmed" ? "check" : e.action === "snoozed" ? "clock" : e.action === "archived" ? "archive" : e.action === "edited" ? "edit" : "history"}/><strong>{activity[e.action]}</strong>{"slot" in e && " · " + slotLabel[e.slot]} · <DateLabel value={e.at} />{"resultingLife" in e && " · " + lifeLabels[e.resultingLife]}</li>)}</ul></details>
  </div>;
}
