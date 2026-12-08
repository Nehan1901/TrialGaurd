"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Draft } from "../domain/subscriptions";
import type { Aggregate } from "../application/contracts";
import { useUnsavedForm } from "./unsaved";
import { DomainError } from "../domain/errors";
import { currencies, labeledOptions, timeZones } from "../demo/form-options";
import { entryReview } from "../local/entry";
import { failureText, filePath, intentLabels, money } from "../local/presentation";
import { DatePicker } from "./date-picker";
import { OptionPicker } from "./option-picker";
import { IndexLink, useWorkspace, useCommand, issueText } from "./workspace";
import { BoundaryLabel, DateLabel, PageHeading } from "./files";
import styles from "./index.module.css";
import shell from "./shell.module.css";

const recordTypes = labeledOptions(["Free trial", "Subscription"]);
const cadences = labeledOptions(["Unknown", "Monthly", "Annual", "Custom"]);
const intents = Object.entries(intentLabels).map(([value, label]) => ({ value, label }));
export function AddFile() {
  return <div className={styles.entryLayout}><div><IndexLink className={styles.textLink} href="/subscriptions">‹ All subscriptions</IndexLink>
    <PageHeading title="Add subscription" /></div><DraftForm /></div>;
}
export function DraftForm({ existing, initialDraft, onDone }: { existing?: Aggregate; initialDraft?: Partial<Draft>; onDone?: () => void }) {
  const { workspace, snapshot } = useWorkspace();
  const [base] = useState(existing);
  const s = base?.subscription;
  const initial = s ?? initialDraft;
  const [review, setReview] = useState<ReturnType<typeof entryReview> | null>(null);
  const [reviewedRevision, setReviewedRevision] = useState<number>();
  const [errorField, setErrorField] = useState("");
  const [error, setError] = useState("");
  const [cadence, setCadence] = useState(initial?.cadence ? initial.cadence.count === 1 && initial.cadence.unit === "month" ? "Monthly" : initial.cadence.count === 1 && initial.cadence.unit === "year" ? "Annual" : "Custom" : "Unknown");
  const heading = useRef<HTMLHeadingElement>(null);
  const action = useCommand();
  const router = useRouter();
  const { bindForm, accept, leave, prompt } = useUnsavedForm();
  const cancel = () => leave(() => onDone ? onDone() : router.push(workspace.href("/subscriptions")));
  useEffect(() => { if (review) heading.current?.focus(); }, [review]);
  const bill = base?.current.billing ?? initialDraft?.billing, cutoff = base?.current.providerCutoff ?? initialDraft?.providerCutoff;
  const sourceZone = bill && bill.precision !== "unknown" ? bill.zone ?? "" : "";
  const cutoffZone = cutoff && cutoff.precision !== "unknown" && cutoff.zone !== (sourceZone || null) ? cutoff.zone ?? "" : "same";
  const hasExact = [bill, cutoff].some(b => b && (b.precision === "instant" || b.precision === "wall_time"));
  const [advanced, setAdvanced] = useState(hasExact || cutoffZone !== "same");
  function clear() { setReview(null); setReviewedRevision(undefined); setError(""); setErrorField(""); action.setIssue(null); }
  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!snapshot) return;
    clear();
    try {
      const result = entryReview(new FormData(e.currentTarget), snapshot.settings.defaultBufferHours, base);
      if (result.command.type === "updateSubscription" && !result.command.patch && !result.command.correction) { setError("Change a field before saving."); return; }
      setReview(result);
    } catch (err) {
      const field = err instanceof DomainError ? err.field?.split(".")[1] : "";
      const messages: Record<string,string> = {
        price: "Enter a nonnegative decimal amount with up to 14 whole digits and six decimal places, and choose its currency.",
        billing: "Check the billing date or timestamp and its source time zone.",
        providerCutoff: "Check the provider cutoff date or timestamp and its source time zone.",
        cancellationUrl: "Enter an HTTPS cancellation URL without sign-in details.",
      };
      const form = e.currentTarget;
      const values = new FormData(form);
      const missingCurrency = field === "price" && !!values.get("amount") && !values.get("currency");
      const blankName = field === "name" && !(form.elements.namedItem("name") as HTMLInputElement).value.trim();
      setError(missingCurrency ? "Choose the currency for this amount." : blankName ? "Enter the subscription name." : messages[field ?? ""] ?? failureText(err));
      const input = ({ billing: values.get("renewalExact") ? "renewalExact" : "renewal",
        providerCutoff: values.get("cutoffExact") ? "cutoffExact" : "cutoff", price: missingCurrency ? "currency" : "amount", cancellationUrl: "url", bufferHours: "buffer"
      } as Record<string, string>)[field ?? ""] ?? field ?? "name";
      setErrorField(input);
      const element = form.elements.namedItem(input) as HTMLElement | null;
      const focusTarget = missingCurrency ? element?.parentElement?.querySelector("button") : element;
      focusTarget?.focus();
    }
  }
  function save(override = false, retryRevision?: number) {
    if (!review || !snapshot) return;
    const expectedRevision = retryRevision ?? reviewedRevision;
    if (retryRevision) setReviewedRevision(retryRevision);
    const cmd = { ...review.command, ...(override ? { duplicateDecision: "save_separately" as const } : {}),
      ...(expectedRevision ? { expectedRevision } : {}) };
    void action.submit(cmd, () => {
      accept();
      workspace.announce(s ? "Changes saved." : "Subscription saved.", s ? window.location.pathname : workspace.href(filePath(cmd.id)));
      if (onDone) onDone(); else router.push(workspace.href(filePath(cmd.id)));
    }, review.reviewedDefaultBufferHours);
  }
  const current = snapshot?.records.find(r => r.subscription.id === s?.id);
  const change = () => clear();
  const validation = (name: string) => error && errorField === name ?
    { "aria-invalid": true as const, "aria-describedby": "entry-error" } : {};
  const inlineError = (field: string) => errorField === field && error ? <small className={styles.error} role="alert" id="entry-error">{error}</small> : null;
  return <div>{prompt}<form ref={bindForm} className={styles.entry} autoComplete="off" onSubmit={preview} onChange={clear}>
    <fieldset disabled={!snapshot || action.busy}><legend>Subscription details</legend><div className={styles.fields}>
      <div className={styles.wide}><label htmlFor="draft-name">Subscription name (required)</label><input id="draft-name" name="name" placeholder="e.g. Music membership" required maxLength={160} defaultValue={initial?.name} {...validation("name")} />{inlineError("name")}</div>
      {!base && <OptionPicker name="kind" label="Record type" options={recordTypes} initialValue={initialDraft?.originType === "paid" ? "Subscription" : "Free trial"} onChange={change} />}
      <OptionPicker name="cadence" label="Billing frequency" options={cadences} initialValue={cadence} onChange={v => { setCadence(v); clear(); }} />
      {cadence === "Custom" && <><label>Interval count<input name="count" required type="number" min="1" max="1000" defaultValue={initial?.cadence?.count ?? 1} /></label>
        <OptionPicker name="unit" label="Interval unit" options={labeledOptions(["day","week","month","year"])} initialValue={initial?.cadence?.unit} onChange={change} /></>}
      <label>Expected renewal amount <small>(optional)</small><input name="amount" {...validation("amount")} placeholder="e.g. 7.99" inputMode="decimal" defaultValue={initial?.price?.amount ?? ""} maxLength={21} />{inlineError("amount") ?? <small>Leave blank if unknown.</small>}</label>
      <div><OptionPicker errorId={errorField === "currency" ? "entry-error" : undefined} name="currency" label="Currency" options={[...currencies,...(initial?.price?.currency && !currencies.some(c => c.value === initial.price?.currency) ? labeledOptions([initial.price!.currency!]) : []),{label:"Unknown",value:""}]} initialValue={initial?.price?.currency ?? ""} searchLabel="Search currencies" onChange={change} />{inlineError("currency")}</div>
      <DatePicker name="renewal" label="Expected renewal date" initialValue={bill?.precision === "civil_date" ? bill.date : ""} onChange={change} />
      <OptionPicker name="timezone" label="Billing time zone" options={timeZones} initialValue={sourceZone} searchLabel="Search time zones" onChange={change} />
      <OptionPicker name="intent" label="Your intent" options={intents} initialValue={initial?.intent} onChange={change} />
      <small className={styles.wide}>Choose the provider’s billing time zone if known. Date-only billing times are estimates.</small>
    </div>
    <details open={advanced} onToggle={e => setAdvanced(e.currentTarget.open)}><summary>Advanced details</summary>
      <div className={styles.fields}>
      <DatePicker name="cutoff" label="Provider cutoff date" initialValue={cutoff?.precision === "civil_date" ? cutoff.date : ""} onChange={change} />
      <label>Billing timestamp<input name="renewalExact" {...validation("renewalExact")} defaultValue={bill && bill.precision !== "unknown" && bill.precision !== "civil_date" ? bill.original : ""} placeholder="YYYY-MM-DDThh:mm±hh:mm" />{inlineError("renewalExact")}</label>
      <label>Cutoff timestamp<input name="cutoffExact" {...validation("cutoffExact")} defaultValue={cutoff && cutoff.precision !== "unknown" && cutoff.precision !== "civil_date" ? cutoff.original : ""} />{inlineError("cutoffExact")}</label>
      <p className={styles.meta}>The provider cutoff is the last time the provider accepts cancellation. A timestamp takes precedence over its date.</p>
      <OptionPicker name="cutoffZone" label="Cutoff time zone" options={[{value:"same",label:"Use source time zone"},...timeZones]} initialValue={cutoffZone} searchLabel="Search cutoff zones" onChange={change} />
      <label>Safety buffer (hours)<input type="number" name="buffer" {...validation("buffer")} min="0" max="8760" defaultValue={initial?.bufferHours} placeholder={String(snapshot?.settings.defaultBufferHours ?? 48)} /><small>Hours to leave before expected billing.</small>{inlineError("buffer")}</label>
      <label>Cancellation URL<input name="url" {...validation("url")} type="url" maxLength={2048} defaultValue={initial?.cancellationUrl ?? ""} />{inlineError("url")}</label>
      <label className={styles.wide}>Notes<textarea name="notes" {...validation("notes")} maxLength={2000} defaultValue={initial?.notes ?? ""} />{inlineError("notes")}</label></div></details>
    {error && !["name","amount","currency","url","renewalExact","cutoffExact","notes","buffer"].includes(errorField) && <p role="alert" id="entry-error">{error}</p>}<button className={shell.button}>Review details</button> <button type="button" className={styles.secondary} onClick={cancel}>Cancel</button>
    </fieldset></form>
    {review && <section className={styles.preview} aria-labelledby="preview-heading"><h2 id="preview-heading" tabIndex={-1} ref={heading}>Record preview</h2>
      <h3>{review.draft.name}</h3><p>{review.kind} · {money(review.draft.price!) ?? "Price unknown"}</p>
      <dl className={styles.settingsList}><div><dt>Recommended action time</dt><dd><DateLabel value={review.deadline.actionAt} />{(review.deadline.basis === "provider_cutoff" ? review.deadline.cutoff.estimated : review.deadline.billing.estimated) && " · Estimated"}{review.deadline.withheld && " · Needs review"}
      {review.deadline.basis !== "unresolved" && (review.deadline.basis === "provider_cutoff" ? " · Provider cutoff" : " · Billing minus safety buffer")}</dd></div>
      <div><dt>Provider cancellation cutoff</dt><dd><BoundaryLabel fact={review.deadline.cutoff} /></dd></div>
      <div><dt>Expected renewal</dt><dd><BoundaryLabel fact={review.deadline.billing} /></dd></div>
      <div><dt>Source time zone</dt><dd>{review.timezone || "Unknown"}</dd></div><div><dt>Your intent</dt><dd>{intentLabels[review.draft.intent]}</dd></div><div><dt>Reminder scheduling</dt><dd>Unscheduled</dd></div></dl>
      {action.issue && <div role="alert"><p>{issueText(action.issue)}</p>
      {action.issue.matches?.map(m => <p key={m.id}>{snapshot?.records.find(r => r.subscription.id === m.id)?.subscription.name} · {m.matched.join(", ")}{m.missing.length > 0 && " · Missing " + m.missing.join(", ")}</p>)}
      {action.issue.code === "revision_conflict" && current && <><p>Latest revision {current.subscription.revision} · {current.subscription.name} · {money(current.subscription.price) ?? "Price unknown"}</p>
        <details><summary>Review latest saved facts</summary><p>{intentLabels[current.subscription.intent]} · {current.subscription.bufferHours} buffer hours</p>
        <p>Billing {current.current.billing.precision === "unknown" ? "unknown" : current.current.billing.original} · Cutoff {current.current.providerCutoff.precision === "unknown" ? "unknown" : current.current.providerCutoff.original}</p><p>{current.subscription.notes}</p></details>
        {base?.current.id === current.current.id && <button disabled={action.busy} onClick={() => save(false,current.subscription.revision)}>Apply my edits to reviewed version</button>}</>}</div>}
      {action.issue?.code !== "revision_conflict" && <button className={shell.button} disabled={action.busy} onClick={() => save(action.issue?.code === "duplicate_warning")}>{action.busy ? "Saving…" : action.issue?.code === "duplicate_warning" ? "Save separately" : s ? "Save changes" : "Save subscription"}</button>}
    </section>}</div>;
}
