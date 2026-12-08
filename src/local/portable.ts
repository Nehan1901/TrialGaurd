import { z } from "zod";
import type { Aggregate, LocalSnapshot } from "../application/contracts";
import { validateRecord } from "../adapters/indexeddb/records";
import { settingsSchema } from "../domain/preferences";
import { id, instant, revision, slotName } from "../domain/values";
import { findMatches } from "../domain/duplicates";

export class BackupFormatError extends Error {}
export const maxBytes = 8 * 1024 * 1024;
const slots = z.strictObject({ id, occurrenceId:id, slot:slotName, planRevision:revision });
const unit = z.strictObject({ subscription:z.unknown(), current:z.unknown(), closed:z.array(z.unknown()).max(5000),
  events:z.array(z.unknown()).max(20000), slots:z.array(slots).max(15003) });
const envelope = z.strictObject({ format:z.literal("trialguard.portable"), formatVersion:z.literal(1), datasetId:id,
  exportedAt:instant, preferences:settingsSchema.optional(), subscriptions:z.array(unit).max(2000) });

export function recordKeys(r: Aggregate) {
  return [r.subscription.id,r.current.id,...r.closed.map(o=>o.id),...r.events.map(e=>e.id),...r.reminders.map(s=>s.id)];
}
export function exportBackup(snapshot: LocalSnapshot, at: string) {
  const subscriptions = snapshot.records.map(({subscription,current,closed,events,reminders})=>({subscription,current,closed,events,
    slots:reminders.map(({id,occurrenceId,slot,planRevision})=>({id,occurrenceId,slot,planRevision}))}));
  const file = JSON.stringify({format:"trialguard.portable",formatVersion:1,datasetId:snapshot.datasetId,exportedAt:at,preferences:snapshot.settings,subscriptions});
  // Only offer files the same release can restore.
  parseBackup(file);
  return file;
}
export function parseBackup(text: string) {
  if (new TextEncoder().encode(text).length > maxBytes) throw new BackupFormatError("Backup exceeds 8 MiB.");
  let depth=0, quoted=false, escaped=false;
  for (const c of text) {
    if (quoted) {
      if (escaped) escaped=false;
      else if (c==="\\") escaped=true;
      else if (c==='"') quoted=false;
    } else if (c==='"') quoted=true;
    else if (c==="{" || c==="[") { if (++depth>24) throw new BackupFormatError("Backup nesting exceeds the supported limit."); }
    else if (c==="}" || c==="]") depth--;
  }
  let json: unknown;
  try { json = JSON.parse(text); }
  catch { throw new BackupFormatError("Choose a valid JSON backup downloaded from TrialGuard."); }
  const parsed = envelope.safeParse(json);
  if (!parsed.success) throw new BackupFormatError("Unsupported backup format or invalid fields.");
  const keys = new Set<string>();
  const records = parsed.data.subscriptions.map(({slots,...facts},index)=>{
    try {
      const record = validateRecord({...facts,reminders:slots.map(slot=>({...slot,desired:"absent",purpose:"decide",plannedAt:null,snoozeUntil:null,atCutoff:false}))});
      for (const key of recordKeys(record)) { if(keys.has(key)) throw new Error(); keys.add(key); }
      return record;
    } catch { throw new BackupFormatError("Invalid or repeated record in subscription "+(index+1)+"."); }
  });
  return {records,preferences:parsed.data.preferences};
}
export function previewBackup(snapshot: LocalSnapshot, backup: ReturnType<typeof parseBackup>, zone: string) {
  const used = new Set(snapshot.records.flatMap(recordKeys));
  const candidates=[...snapshot.records];
  return backup.records.map(record=>{
    const collision=recordKeys(record).some(key=>used.has(key));
    const matches=findMatches(record,candidates,zone).map(match=>candidates.find(r=>r.subscription.id===match.id)!.subscription.name);
    candidates.push(record);
    return {record,collision,matches};
  });
}
export function checkpoint(snapshot: LocalSnapshot) {
  return JSON.stringify([snapshot.datasetId,snapshot.settings.revision,...snapshot.records.map(r=>r.subscription.id+"."+r.subscription.revision).sort()]);
}
