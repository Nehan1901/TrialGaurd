"use client";
import {useRef,useState} from "react";
import {useWorkspace} from "./workspace";
import {BackupFormatError,checkpoint,exportBackup,maxBytes,parseBackup,previewBackup} from "../local/portable";
import {DomainError} from "../domain/errors";
import styles from "./index.module.css";

type Review={expected:string; rows:ReturnType<typeof previewBackup>; preferences:ReturnType<typeof parseBackup>["preferences"]};
export function Backup() {
  const {workspace,snapshot}=useWorkspace();
  const [review,setReview]=useState<Review|null>(null);
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [settings,setSettings]=useState(false);
  const [clear,setClear]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  if (!snapshot || workspace.demo) return null;
  async function run(work:()=>Promise<void>) {
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");workspace.announce("");
    try {await work();}
    catch(e) {setError(e instanceof BackupFormatError ? e.message : e instanceof DomainError && e.code==="revision_conflict" ? "Your files changed. Preview again before continuing." :
      "The operation could not finish. Check the file format, available storage and backup limits, then try again.");}
    finally {lock.current=false;setBusy(false);}
  }
  return <section className={styles.section}><h2>Backup and recovery</h2>
    <p>Download a backup before changing browsers or clearing site data. Anyone with the JSON file can read your subscriptions and notes.</p>
    <fieldset disabled={busy} className={styles.backup}><legend>Personal files</legend>
      <button type="button" className={styles.secondary} onClick={()=>void run(async()=>{
        const file=exportBackup(await workspace.personalSnapshot(),new Date().toISOString());
        const url=URL.createObjectURL(new Blob([file],{type:"application/json"}));
        const link=document.createElement("a");link.href=url;link.download="trialguard-"+new Date().toISOString().slice(0,10)+".json";link.click();
        setTimeout(()=>URL.revokeObjectURL(url),60000);workspace.announce("Backup download started.");
      })}>Download JSON backup</button>
      <label>Preview a backup <input type="file" accept=".json,application/json" onChange={e=>{
        const file=e.target.files?.[0];e.target.value="";setReview(null);setClear("");if(!file)return;
        void run(async()=>{
          if(file.size>maxBytes)throw new BackupFormatError("Choose a backup of 8 MiB or smaller.");
          const backup=parseBackup(await file.text());
          const current=await workspace.personalSnapshot();
          const rows=previewBackup(current,backup,workspace.reportingZone);
          setReview({expected:checkpoint(current),rows,preferences:backup.preferences});setSettings(false);
          setSelected(new Set(rows.filter(r=>!r.collision&&!r.matches.length).map(r=>r.record.subscription.id)));
        });
      }}/></label>
      {review && <div><h3>Restore to personal files</h3><p>{review.rows.length} {review.rows.length===1?"subscription":"subscriptions"} in this backup. Files with an existing ID are skipped. Select a similar subscription only to keep both records.</p>
        <ul>{review.rows.map(({record,collision,matches})=><li key={record.subscription.id}><label><input type="checkbox" disabled={collision} checked={selected.has(record.subscription.id)} onChange={e=>{
          const next=new Set(selected);if(e.target.checked)next.add(record.subscription.id);else next.delete(record.subscription.id);setSelected(next);
        }}/>{record.subscription.name}{collision ? " · ID already present" : matches.length ? " · Similar to "+matches.join(", ") : " · New"}</label></li>)}</ul>
        {review.preferences && <label><input type="checkbox" checked={settings} onChange={e=>setSettings(e.target.checked)}/>Restore preferences · {review.preferences.defaultBufferHours} buffer hours, {review.preferences.displayZone??"device time zone"}</label>}
        <div className={styles.controls}><button disabled={!selected.size&&!settings} onClick={()=>void run(async()=>{
          await workspace.maintain(review.expected,{kind:"restore",records:review.rows.filter(r=>selected.has(r.record.subscription.id)).map(r=>r.record),preferences:settings?review.preferences:undefined});
          setReview(null);workspace.announce("Backup restored.");
        })}>Restore selected files</button><button onClick={()=>setReview(null)}>Cancel preview</button></div></div>}
      <button className={styles.danger} onClick={()=>{setReview(null);setClear(checkpoint(snapshot));}}>Delete all personal data</button>
      {clear && <div><p>Delete all personal subscriptions, history and tracking preferences from this browser? Download a backup first. This cannot be undone.</p>
        <div className={styles.controls}><button onClick={()=>setClear("")}>Keep my data</button>
        <button onClick={()=>void run(async()=>{await workspace.maintain(clear,{kind:"clear"});setClear("");workspace.announce("Personal data deleted.");})}>Confirm delete all personal data</button></div></div>}
    </fieldset>{error&&<p role="alert">{error}</p>}</section>;
}
