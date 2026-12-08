"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useUnsavedForm } from "./unsaved";
import { OfflineStatus } from "./offline-shell";
import { Backup } from "./backup";
import { Appearance } from "./appearance";
import { PageHeading } from "./files";
import { OptionPicker } from "./option-picker";
import { timeZones } from "../demo/form-options";
import type { Settings } from "../domain/preferences";
import { issueText, useCommand, useWorkspace } from "./workspace";
import styles from "./index.module.css";
import shell from "./shell.module.css";

function Preferences({ settings }: { settings: Settings }) {
  const { workspace } = useWorkspace();
  const [draft, setDraft] = useState<{ revision: number; buffer: string; zone: string } | null>(null);
  const values = draft ?? { revision: settings.revision, buffer: String(settings.defaultBufferHours), zone: settings.displayZone ?? "" };
  const dirty = !!draft && (draft.buffer !== String(settings.defaultBufferHours) || draft.zone !== (settings.displayZone ?? ""));
  const { bindForm, accept, prompt } = useUnsavedForm(dirty);
  const cmd = useCommand();
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft) return;
    void cmd.submit({ type: "updatePreferences", expectedRevision: draft.revision, patch: {
      displayZone: draft.zone || null, defaultBufferHours: Number(draft.buffer) } }, () => {
      accept(); setDraft(null);
      workspace.announce("Preferences saved.");
    });
  }
  return <>{prompt}<form ref={bindForm} className={styles.entry} onSubmit={save}><fieldset disabled={cmd.busy}><legend>Tracking preferences</legend>
    <label>Default safety buffer (hours)<input type="number" required name="buffer" min="0" max="8760" value={values.buffer}
      onChange={event => setDraft({ ...values, buffer: event.target.value })} /></label>
    <p className={styles.meta}>Applies to newly filed subscriptions.</p>
    <OptionPicker name="displayZone" label="Display time zone" value={values.zone} options={[{value:"",label:"Device time zone"},...timeZones.slice(1)]} searchLabel="Search display zones" onChange={zone => setDraft({ ...values, zone })} />
    {cmd.issue && <p role="alert">{issueText(cmd.issue)} {cmd.issue.code === "revision_conflict" && <button type="button" onClick={() => { setDraft({ ...values, revision: settings.revision }); cmd.setIssue(null); }}>Use my settings over revision {settings.revision} ({settings.defaultBufferHours} hours, {settings.displayZone ?? "device time zone"})</button>}</p>}
    <button className={shell.button} disabled={!dirty || cmd.issue?.code === "revision_conflict"}>Save preferences</button></fieldset></form></>;
}
export function SettingsPage() {
  const { workspace, snapshot } = useWorkspace();
  const [reset,setReset] = useState(false);
  const [busy,setBusy] = useState(false);
  return <><PageHeading title="Settings" /><div className={styles.settings}><section><h2>Appearance</h2><Appearance /></section>
    {snapshot && <Preferences key={snapshot.datasetId} settings={snapshot.settings} />}
    <Backup />
    <section><h2>Workspace</h2><OfflineStatus /><p>Install from your browser’s app menu or Add to Home Screen where available.</p><p>{workspace.demo ? "Demo files use a fixed sample clock." : "Personal files are stored in this browser profile. Clearing site data or browser eviction can remove them."}</p>
      <Link href={workspace.demo ? "/" : "/demo"}>{workspace.demo ? "Open personal workspace" : "Open demo workspace"}</Link>
      {workspace.demo && <div className={styles.controls}>{reset ? <><p>Replace all demo files and demo preferences with the sample set?</p><button disabled={busy} onClick={async () => {
        setBusy(true); await workspace.open(true); setBusy(false); setReset(false); if (!workspace.current().error) workspace.announce("Demo files reset.");
      }}>Confirm demo reset</button><button disabled={busy} onClick={() => setReset(false)}>Back</button></> : <button onClick={() => setReset(true)}>Reset demo files</button>}</div>}</section></div></>;
}
