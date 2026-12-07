"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { displayCivilDate, previewFromForm, type DraftPreview } from "../demo/preview";
import { currencies, labeledOptions, timeZones } from "../demo/form-options";
import { DatePicker } from "./date-picker";
import { OptionPicker } from "./option-picker";
import { intents } from "../demo/subscriptions";
import styles from "./index.module.css";
import shell from "./shell.module.css";

const subscribe = () => () => undefined;
const recordTypes = labeledOptions(["Free trial", "Subscription"]);
const cadences = labeledOptions(["Unknown", "Monthly", "Annual", "Custom"]);
const intentOptions = labeledOptions(intents);

export function DraftForm() {
  const interactive = useSyncExternalStore(subscribe, () => true, () => false);
  const [preview, setPreview] = useState<DraftPreview | null>(null);
  const [nameError, setNameError] = useState(false);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preview) previewHeading.current?.focus();
  }, [preview]);

  function clearPreview() {
    setPreview(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = previewFromForm(new FormData(event.currentTarget));
    setPreview(result);
    setNameError(!result);
    if (!result) nameInput.current?.focus();
  }

  return (
    <div>
      <form className={styles.entry} method="post" autoComplete="off" onSubmit={submit} onChange={clearPreview}>
        <fieldset disabled={!interactive}>
          <legend>Subscription details</legend>
          <div className={styles.fields}>
            <div className={styles.wide}>
              <label htmlFor="draft-name">Subscription name</label>
              <input ref={nameInput} id="draft-name" name="name" maxLength={100} required
                placeholder="e.g. Fieldnotes Studio…" aria-invalid={nameError || undefined}
                aria-describedby={nameError ? "name-error" : undefined} onChange={() => setNameError(false)} />
              {nameError && <p id="name-error" role="alert" className={styles.error}>Enter the subscription name.</p>}
            </div>
            <OptionPicker name="kind" label="Record type" options={recordTypes} onChange={clearPreview} />
            <OptionPicker name="cadence" label="Cadence" options={cadences} onChange={clearPreview} />
            <div>
              <label htmlFor="draft-amount">Amount <small>(optional)</small></label>
              <input id="draft-amount" name="amount" type="number" inputMode="decimal" min="0" max="999999999" step="0.000001"
                aria-describedby="amount-hint" />
              <p className={styles.meta} id="amount-hint">Leave blank if unknown.</p>
            </div>
            <OptionPicker name="currency" label="Currency" options={currencies} searchLabel="Search currencies"
              onChange={clearPreview} />
            <DatePicker name="renewal" label="Expected renewal date" onChange={clearPreview} />
            <DatePicker name="cutoff" label="Provider cutoff date" onChange={clearPreview} />
            <OptionPicker name="timezone" label="Source time zone" options={timeZones} searchLabel="Search time zones"
              onChange={clearPreview} />
            <OptionPicker name="intent" label="Your intent" options={intentOptions} onChange={clearPreview} />
          </div>
          <button type="submit" className={shell.button}>Preview record</button>
        </fieldset>
        <noscript><p>Enable JavaScript to preview a record.</p></noscript>
      </form>
      {preview && (
        <section className={styles.preview} aria-labelledby="preview-heading">
          <h2 ref={previewHeading} id="preview-heading" tabIndex={-1}>Record preview</h2>
          <h3>{preview.name}</h3>
          <p>{preview.kind} · {preview.price}</p>
          <dl className={styles.settingsList}>
            <div><dt>Cadence</dt><dd>{preview.cadence}</dd></div>
            <div><dt>Recommended action time</dt><dd>Unavailable in this preview</dd></div>
            <div><dt>Provider cancellation cutoff</dt><dd>{displayCivilDate(preview.cutoff)}</dd></div>
            <div><dt>Expected renewal</dt><dd>{displayCivilDate(preview.renewal)}</dd></div>
            <div><dt>Source time zone</dt><dd>{preview.timezone || "Unknown"}</dd></div>
            <div><dt>Your intent</dt><dd>{preview.intent}</dd></div>
            <div><dt>Cancellation confirmation</dt><dd>Unconfirmed</dd></div>
            <div><dt>Reminder scheduling</dt><dd>Unscheduled</dd></div>
          </dl>
          <p className={styles.meta}>This record is a preview. Saving is unavailable.</p>
        </section>
      )}
    </div>
  );
}
