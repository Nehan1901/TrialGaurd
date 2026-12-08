import {describe,it,expect} from "vitest";
import {fixture,uuid} from "../application/fixtures.test-support";
import {exportBackup,parseBackup,previewBackup} from "./portable";

function sample() {
  const f=fixture();f.create({price:{amount:"1.000001",currency:"EUR"}});
  const snapshot={...f.snapshot(),datasetId:uuid(88)};
  const text=exportBackup(snapshot,f.env.now());return {text,snapshot};
}
describe("portable v1",()=>{
  it("round trips evidence and exact quotes and excludes derived reminder times",()=>{
    const {text,snapshot}=sample();
    expect(text).not.toContain("plannedAt");
    const restored=parseBackup(text);
    const {reminders,...facts}=snapshot.records[0];
    expect(restored.records[0]).toMatchObject(facts);
    expect(restored.records[0].reminders.map(r=>r.id)).toEqual(reminders.map(r=>r.id));
    expect(previewBackup(snapshot,restored,"UTC")[0].collision).toBe(true);
  });
  it("flags similar files with distinct identities for deliberate selection",()=>{
    const {snapshot,text}=sample();
    const backup=parseBackup(text.replaceAll(/00000000-0000-4000-8000-/g, "11111111-0000-4000-8000-"));
    expect(previewBackup(snapshot,backup,"UTC")[0]).toMatchObject({collision:false,matches:["Sample 1"]});
  });
  it("rejects incompatible, oversized, nested, repeated and inconsistent units",()=>{
    const {text}=sample(),file=JSON.parse(text);
    expect(()=>parseBackup(text.replace('"formatVersion":1','"formatVersion":2'))).toThrow();
    expect(()=>parseBackup(" ".repeat(8*1024*1024+1))).toThrow();
    expect(()=>parseBackup("[".repeat(25))).toThrow();
    expect(()=>parseBackup(JSON.stringify({...file,subscriptions:[...file.subscriptions,...file.subscriptions]}))).toThrow();
    file.subscriptions[0].current.subscriptionId=uuid(404);
    expect(()=>parseBackup(JSON.stringify(file))).toThrow();
  });
});
