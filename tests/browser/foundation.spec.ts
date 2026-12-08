import {test,expect,chromium} from "@playwright/test";
import {readFile} from "node:fs/promises";

test("installs the public shell, tracks offline and reconnects",async({baseURL},info)=>{
  const context=await chromium.launchPersistentContext(info.outputPath("synthetic-profile"),{baseURL,channel:"chromium"});
  try {
  const page=await context.newPage();
  await page.goto("/settings");
  await expect(page.getByText("Ready for offline use in this browser.")).toBeVisible();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const cdp=await context.newCDPSession(page);
  expect((await cdp.send("Page.getInstallabilityErrors")).installabilityErrors).toEqual([]);
  const paths=await page.evaluate(async()=>{const [key]=await caches.keys();return (await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname);});
  expect(paths).toContain("/subscriptions/file");
  expect(paths.some(p=>p.startsWith("/api/"))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("link",{name:"Subscriptions",exact:true}).click();
  await page.getByRole("link",{name:"+ Add subscription"}).click();
  await page.getByLabel("Subscription name").fill("Offline synthetic");
  await page.getByRole("button",{name:"Review details"}).click();
  await page.getByRole("button",{name:"Save subscription"}).click();
  await expect(page.getByRole("article")).toContainText("Offline synthetic");
  await page.reload();
  await expect(page.getByRole("article")).toContainText("Offline synthetic");
  await page.goto("/demo/subscriptions");await expect(page.getByText("24 of 24 records")).toBeVisible();
  await context.setOffline(false);
  await page.goto("/subscriptions");await expect(page.getByText("1 of 1 record")).toBeVisible();
  } finally { await context.close(); }
});

test("previews backups and restores atomically after a failed transaction",async({page},info)=>{
  await page.goto("/add");
  await page.getByLabel("Subscription name").fill("Backup synthetic");
  await page.getByRole("button",{name:"Review details"}).click();
  await page.getByRole("button",{name:"Save subscription"}).click();
  await expect(page.getByRole("article")).toBeVisible();
  const url=page.url();
  await page.getByRole("button",{name:"Edit subscription"}).click();
  await page.getByLabel("Subscription name").fill("Edited synthetic");
  await page.getByRole("button",{name:"Review details"}).click();
  await page.getByRole("button",{name:"Save changes"}).click();
  await expect(page.getByRole("article")).toContainText("Edited synthetic");
  await page.goto("/settings");
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download JSON backup"}).click();
  const file=info.outputPath("synthetic.json");await (await download).saveAs(file);
  const data=JSON.parse(await readFile(file,"utf8"));expect(data.subscriptions[0].events).toHaveLength(2);
  const upload=page.getByLabel("Preview a backup");
  await upload.setInputFiles(file);
  await expect(page.getByLabel(/ID already present/)).toBeDisabled();
  await page.getByRole("button",{name:"Delete all personal data",exact:true}).click();
  await page.getByRole("button",{name:"Keep my data"}).click();
  await page.getByRole("button",{name:"Delete all personal data",exact:true}).click();
  await page.getByRole("button",{name:"Confirm delete all personal data"}).click();
  await expect(page.getByRole("status")).toContainText("Personal data deleted");
  await upload.setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from("{}")});
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await upload.setInputFiles(file);
  await expect(page.getByLabel("Edited synthetic · New")).toBeChecked();
  await page.screenshot({path:info.outputPath("backup-preview.png")});
  await page.evaluate(()=>{const add=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(...args){
    if(this.name==="subscriptionEvents"){IDBObjectStore.prototype.add=add;this.transaction.abort();throw new Error("test interruption");}return add.apply(this,args);
  };});
  await page.getByRole("button",{name:"Restore selected files"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await page.getByRole("button",{name:"Restore selected files"}).click();
  await expect(page.getByRole("status")).toContainText("Backup restored");
  await page.goto(url);await expect(page.getByRole("article")).toContainText("Edited synthetic");
  await page.getByText("Activity and billing history").click();await expect(page.getByText("Subscription updated")).toBeVisible();
  await page.goto("/demo/settings");await expect(page.getByRole("button",{name:"Delete all personal data"})).toHaveCount(0);
});

test("a new worker waits for open tabs before replacing its shell cache", async({browser,baseURL})=>{
  // Serve the real worker on a separate loopback origin. Only its release key changes.
  const {createServer}=await import("node:http");
  const original=await readFile("public/sw.js","utf8");
  let generation="one";
  const server=createServer(async(req,res)=>{
    try {
      const path=req.url??"/";
      if(path==="/sw.js"){
        res.writeHead(200,{"Content-Type":"application/javascript","Cache-Control":"no-store"});
        res.end(original.replace(/const CACHE="[^"]+"/,'const CACHE="trialguard-shell-'+generation+'"'));return;
      }
      if (generation === "modified" && path === "/add") {
        res.writeHead(200, {"Content-Type":"text/html"});
        res.end("<p>Unexpected server content</p>");
        return;
      }
      const upstream=await fetch(new URL(path,baseURL));
      res.writeHead(upstream.status,{"Content-Type":upstream.headers.get("content-type")??"application/octet-stream"});
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {res.writeHead(503);res.end();}
  });
  await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
  const address=server.address();if(!address||typeof address==="string")throw new Error("Missing test port");
  const url="http://127.0.0.1:"+address.port+"/settings";
  const context=await browser.newContext();
  try {
    const first=await context.newPage();await first.goto(url);
    await first.waitForFunction(()=>!!navigator.serviceWorker.controller);
    generation="modified";
    const failedState = await first.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const result = new Promise<string>(resolve => registration.addEventListener("updatefound", () => {
        const worker = registration.installing!;
        worker.addEventListener("statechange", () => {
          if (worker.state === "redundant" || worker.state === "installed") resolve(worker.state);
        });
      }, {once:true}));
      await registration.update();
      return result;
    });
    expect(failedState).toBe("redundant");
    expect(await first.evaluate(()=>caches.keys())).toEqual(["trialguard-shell-one"]);
    generation="two";
    await first.evaluate(async()=>{await (await navigator.serviceWorker.ready).update();});
    await first.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
    expect(await first.evaluate(()=>caches.keys())).toContain("trialguard-shell-one");
    await first.close();
    const next=await context.newPage();await next.goto(url);
    await next.waitForFunction(async()=>!(await caches.keys()).includes("trialguard-shell-one"));
    expect(await next.evaluate(()=>caches.keys())).toContain("trialguard-shell-two");
  } finally {await context.close();server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
});

test("a settings change in another tab invalidates a restore approval",async({page,context})=>{
  await page.goto("/settings");
  const data={format:"trialguard.portable",formatVersion:1,datasetId:"00000000-0000-4000-8000-000000000001",exportedAt:"2026-12-08T12:00:00Z",preferences:{defaultBufferHours:3,displayZone:null,revision:1},subscriptions:[]};
  await page.getByLabel("Preview a backup").setInputFiles({name:"prefs.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
  await page.getByLabel(/Restore preferences/).check();
  const other=await context.newPage();await other.goto("/settings");
  await other.getByLabel("Default safety buffer (hours)").fill("24");
  await other.getByRole("button",{name:"Save preferences"}).click();
  await expect(other.getByRole("status")).toContainText("Preferences saved");
  await page.getByRole("button",{name:"Restore selected files"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Your files changed");
  await page.reload();await expect(page.getByLabel("Default safety buffer (hours)")).toHaveValue("24");
});
