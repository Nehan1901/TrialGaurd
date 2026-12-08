import { expect, test, type Page } from "@playwright/test";

const clock = new Date("2026-07-01T12:00:00Z");
test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(clock); });

async function choose(page: Page, field: string, option: string) {
  await page.getByRole("button", { name: new RegExp("^" + field + " ") }).click();
  await page.getByRole("dialog", { name: "Choose " + field.toLowerCase() })
    .getByRole("button", { name: new RegExp("^" + option + "(?:$| )") }).click();
}

async function draft(page: Page, name: string, price = "", currency = "USD", intent = "") {
  await page.goto("/add");
  await page.getByLabel("Subscription name").fill(name);
  await page.getByLabel(/renewal amount/i).fill(price);
  if (price || currency !== "USD") await choose(page, "Currency", currency);
  if (intent) await choose(page, "Your intent", intent);
  await choose(page, "Billing frequency", "Monthly");
  await page.getByRole("textbox", { name: /Expected renewal date/ }).fill("2026-07-06");
  await choose(page, "Billing time zone", "UTC");
  await page.getByRole("button", { name: "Review details" }).click();
}

async function save(page: Page, name: string) {
  await page.getByRole("button", { name: "Save subscription", exact: true }).click();
  await expect(page.getByRole("article").getByRole("heading", { name, exact: true })).toBeVisible();
  return page.url();
}

async function confirm(page: Page, action: string) {
  await page.getByRole("button", { name: action, exact: true }).click();
  await page.getByRole("button", { name: "Confirm " + action.toLowerCase(), exact: true }).click();
}

async function summary(page: Page) {
  await page.goto("/");
  await page.getByText("Next 7 days", { exact: false }).click();
}

test("files a personal trial, persists its deadline, and recalculates exact risk and accepted commitments", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "No subscriptions yet" })).toBeVisible();
  await draft(page, "Drawing Studio", "12.123456");
  await expect(page.getByRole("region", {name:"Record preview"}).locator('time[datetime="2026-07-04T00:00:00Z"]')).toBeVisible();
  const url = await save(page, "Drawing Studio");
  await page.reload();
  await expect(page.getByText("USD 12.123456")).toBeVisible();
  await summary(page);
  await expect(page.getByRole("definition").filter({ hasText: "USD 12.123456" })).toBeVisible();
  await page.goto(url);
  await page.getByRole("button", {name:"Edit subscription"}).click();
  await page.getByLabel(/renewal amount/i).fill("15.100001");
  await page.getByRole("textbox", {name:/Expected renewal date/}).fill("2026-07-07");
  await page.getByRole("button", {name:"Review details"}).click();
  await page.getByRole("button", {name:"Save changes"}).click();
  await expect(page.getByRole("article").locator('time[datetime="2026-07-05T00:00:00Z"]')).toBeVisible();
  await expect(page).toHaveURL(url);
  await draft(page, "Unknown rate"); await save(page, "Unknown rate");
  await expect(page.getByText("Price unknown", { exact:true })).toBeVisible();
  await draft(page, "Euro journal", "3.25", "EUR"); await save(page, "Euro journal");
  await draft(page, "Accepted journal", "6", "GBP", "Continue subscription"); await save(page, "Accepted journal");
  await summary(page);
  await expect(page.getByText("EUR 3.25 · USD 15.100001", {exact:true})).toBeVisible();
  await expect(page.getByText("GBP 6.00", {exact:true})).toBeVisible();
  await expect(page.getByText("1 at risk · 0 planned")).toBeVisible();
});

test("requires deliberate duplicate override and a separate cancellation confirmation", async ({ page }) => {
  await draft(page, "Paper Ledger", "0"); const first = await save(page, "Paper Ledger");
  await draft(page, "Paper Ledger", "0");
  await page.getByRole("button", {name:"Save subscription"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("similar subscription");
  await page.getByRole("button", {name:"Save separately"}).click();
  await expect(page.getByRole("article")).toBeVisible();
  expect(page.url()).not.toBe(first);
  await page.goto("/subscriptions"); await expect(page.getByText("2 of 2 records")).toBeVisible();
  await page.goto(first);
  const action = page.getByRole("button", {name:"Record cancellation",exact:true});
  await action.click();
  await expect(page.getByText("Unconfirmed")).toBeVisible();
  await page.getByRole("textbox", {name:/Access end date/}).fill("2026-07-12");
  await page.getByRole("button", {name:"Confirm record cancellation"}).click();
  await expect(page.getByRole("article").getByText("Cancelled", {exact:true})).toBeVisible();
  await expect(page.getByText("2026-07-12", {exact:true})).toBeVisible();
  await expect(page.getByRole("article").getByText("USD 0.00")).toBeVisible();
});

test("snoozes and acknowledges local slots, archives, restores, advances and deletes a file", async ({ page }) => {
  await draft(page, "Print Library", "8"); const url = await save(page, "Print Library");
  await page.getByRole("button", {name:"Snooze reminder for primary"}).click();
  const until = page.getByLabel("Snooze until", {exact:false});
  await until.fill("2026-07-07T10:00Z");
  await page.getByRole("button", {name:"Confirm snooze reminder"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await until.fill("2026-07-04T10:00Z");
  await page.getByRole("button", {name:"Confirm snooze reminder"}).click();
  await expect(page.locator('time[datetime="2026-07-04T10:00:00Z"]')).toBeVisible();
  await page.getByRole("button", {name:"Mark billing cycle reviewed"}).click();
  await page.getByRole("button", {name:"Confirm review billing cycle"}).click();
  await expect(page.getByRole("button", {name:"Mark billing cycle reviewed"})).toHaveCount(0);
  await expect(page.getByText("Billing cycle reviewed",{exact:true}).first()).toBeVisible();
  await expect(page.getByRole("button",{name:"Snooze reminder for follow_up"})).toBeVisible();
  await expect(page.getByText("Unconfirmed")).toBeVisible();
  await page.getByText("More actions",{exact:true}).click();
  await confirm(page, "Archive");
  await expect(page.getByRole("button", {name:"Restore"})).toBeVisible();
  await page.goto("/subscriptions");
  await expect(page.getByText("0 of 1 record")).toBeVisible();
  await page.getByLabel("Show files").selectOption("archived");
  await page.getByRole("link", {name:/Print Library/}).click();
  await page.getByText("More actions",{exact:true}).click();
  await confirm(page, "Restore");
  await page.getByRole("button", {name:"Advance billing cycle"}).click();
  await page.getByLabel(/Use projected billing date/).check();
  await page.getByLabel(/trial converted/).check();
  await page.getByRole("button", {name:"Confirm advance billing cycle"}).click();
  await expect(page.getByText("Billing cycle 2 · renewal")).toBeVisible();
  await expect(page.getByRole("article").getByText("Active subscription")).toBeVisible();
  await page.getByText("Activity and billing history", {exact:true}).click();
  await expect(page.getByText(/Billing cycle 1 · closed/)).toBeVisible();
  await confirm(page, "Delete subscription");
  await expect(page.getByRole("heading", {name:"No subscriptions yet"})).toBeVisible();
  await page.goto(url); await expect(page.getByRole("heading", {name:"File unavailable"})).toBeVisible();
});

test("keeps personal files and preferences separate from a resettable demo", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Default safety buffer (hours)").fill("24");
  await choose(page, "Display time zone", "UTC");
  await page.getByRole("button", {name:"Save preferences"}).click();
  await expect(page.getByRole("status")).toContainText("Preferences saved");
  await page.reload();
  await expect(page.getByLabel("Default safety buffer (hours)")).toHaveValue("24");
  await expect(page.getByRole("button", {name:"Display time zone UTC"})).toBeVisible();
  await draft(page, "Personal test file", "11");
  await expect(page.getByRole("region", {name:"Record preview"}).locator('time[datetime="2026-07-05T00:00:00Z"]')).toBeVisible();
  const personal = await save(page, "Personal test file");
  await page.getByRole("link", {name:"Explore demo files"}).click();
  await page.getByRole("link", {name:"Subscriptions",exact:true}).click();
  await expect(page.getByText("24 of 24 records")).toBeVisible();
  await expect(page.getByRole("link", {name:/Personal test file/})).toHaveCount(0);
  await page.getByRole("link", {name:"+ Add subscription"}).click();
  await page.getByLabel("Subscription name").fill("Demo-only test file");
  await page.getByRole("button", {name:"Review details"}).click();
  const demo = await save(page, "Demo-only test file");
  await page.getByRole("link", {name:"Settings",exact:true}).click();
  await expect(page.getByLabel("Default safety buffer (hours)")).toHaveValue("48");
  await page.getByRole("button", {name:"Reset demo files"}).click();
  await page.getByRole("button", {name:"Confirm demo reset"}).click();
  await expect(page.getByRole("status")).toContainText("Demo files reset.");
  await page.goto(demo); await expect(page.getByRole("heading", {name:"File unavailable"})).toBeVisible();
  await page.goto(personal); await expect(page.getByRole("article").getByRole("heading", {name:"Personal test file"})).toBeVisible();
  await page.goto("/subscriptions"); await expect(page.getByText("1 of 1 record")).toBeVisible();
});

test("recovers a stale editor without overwriting unrelated changes from another tab", async ({ page, context }) => {
  await draft(page, "Shared file", "9"); const url = await save(page, "Shared file");
  const other = await context.newPage(); await other.clock.setFixedTime(clock); await other.goto(url);
  await other.getByRole("button", {name:"Edit subscription"}).click();
  await other.getByLabel(/renewal amount/i).fill("18.50");
  await page.getByRole("button", {name:"Edit subscription"}).click();
  await page.getByLabel("Subscription name").fill("Revised file");
  await page.getByRole("button", {name:"Review details"}).click();
  await page.getByRole("button", {name:"Save changes"}).click();
  await expect(page.getByRole("article").getByRole("heading", {name:"Revised file"})).toBeVisible();
  await other.getByRole("button", {name:"Review details"}).click();
  await other.getByRole("button", {name:"Save changes"}).click();
  await expect(other.getByRole("main").getByRole("alert")).toContainText("Another tab changed");
  await expect(other.getByLabel(/renewal amount/i)).toHaveValue("18.50");
  await other.getByRole("button", {name:"Apply my edits to reviewed version"}).click();
  await expect(other.getByRole("article").getByRole("heading", {name:"Revised file"})).toBeVisible();
  await expect(page.getByRole("article").getByText("USD 18.50")).toBeVisible();
});

test("keeps the reviewed draft after a quota failure and commits only once on retry", async ({ page }) => {
  await draft(page, "Retry file", "7");
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "reminders") {
        IDBObjectStore.prototype.add = add;
        throw new DOMException("Simulated quota limit", "QuotaExceededError");
      }
      return add.apply(this, args);
    };
  });
  await page.getByRole("button", {name:"Save subscription"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Free some browser storage");
  await page.getByRole("link",{name:"Settings",exact:true}).click();
  await page.getByRole("button",{name:"Keep editing"}).click();
  await expect(page.getByLabel("Subscription name")).toHaveValue("Retry file");
  await expect(page.getByText("Subscription saved.")).toHaveCount(0);
  await page.getByRole("button", {name:"Save subscription"}).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page.getByRole("article").getByRole("heading", {name:"Retry file"})).toBeVisible();
  await page.goto("/subscriptions"); await expect(page.getByText("1 of 1 record")).toBeVisible();
});

test("checks due work on return and removes elapsed risk without advancing the trial", async ({ page, context }) => {
  await draft(page, "Timed trial", "4"); const url = await save(page, "Timed trial");
  await page.clock.setFixedTime(new Date("2026-07-05T10:00:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText("Action due", {exact:true})).toBeVisible();
  await page.getByText("Activity and billing history", {exact:true}).click();
  await expect(page.getByText(/Immediate reminder planned/)).toHaveCount(1);
  await page.reload();
  await page.getByText("Activity and billing history", {exact:true}).click();
  await expect(page.getByText(/Immediate reminder planned/)).toHaveCount(1);

  const live = await context.newPage();
  await live.clock.install({ time: new Date("2026-07-05T23:59:50Z") });
  await summary(live);
  await expect(live.getByRole("definition").filter({hasText:"USD 4.00"})).toBeVisible();
  await live.clock.runFor(11_000);
  await expect(live.getByRole("definition").filter({hasText:"USD 4.00"})).toHaveCount(0);
  await expect(live.getByRole("heading", {name:"Needs review"})).toBeVisible();
  await live.goto(url);
  await expect(live.getByRole("article").getByText("Active trial", {exact:true})).toBeVisible();
  await expect(live.getByText("Billing cycle 1 · trial end")).toBeVisible();
});

test("recovers local opening and version changes without losing the form", async ({ page }) => {
  await page.addInitScript(() => {
    const factory = window.indexedDB;
    Object.defineProperty(window, "indexedDB", {
      configurable: true, get() { throw new DOMException("Simulated denial", "SecurityError"); }
    });
    window.addEventListener("enable-test-storage", () => Object.defineProperty(window, "indexedDB", { value: factory }));
  });
  await page.goto("/add");
  const main = page.getByRole("main");
  await expect(main.getByRole("alert")).toContainText("Allow site storage");
  await page.evaluate(() => window.dispatchEvent(new Event("enable-test-storage")));
  await page.getByRole("button", {name:"Reopen storage"}).click();
  await page.getByLabel("Subscription name").fill("Recovered trial");
  // Mimic a second app version whose upgrade is interrupted. The open UI must close its handle.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const upgrade = indexedDB.open("trialguard-personal", 2);
    upgrade.onupgradeneeded = () => upgrade.transaction!.abort();
    upgrade.onerror = () => resolve();
    upgrade.onsuccess = () => { upgrade.result.close(); reject(new Error("Unexpected upgrade")); };
  }));
  await expect(main.getByRole("alert")).toContainText(/Reopen storage/);
  await page.getByRole("button", {name:"Reopen storage"}).click();
  await expect(main.getByRole("alert")).toHaveCount(0);
  await expect(page.getByLabel("Subscription name")).toHaveValue("Recovered trial");
  await page.getByRole("button", {name:"Review details"}).click();
  await save(page, "Recovered trial");
});

test("asks for a fresh deadline preview when another tab changes the default before save", async ({ page, context }) => {
  await draft(page, "Reviewed default", "2");
  const settings = await context.newPage();
  await settings.goto("/settings");
  await settings.getByLabel("Default safety buffer (hours)").fill("72");
  await settings.getByRole("button", {name:"Save preferences"}).click();
  await expect(settings.getByRole("status")).toContainText("Preferences saved");
  await page.getByRole("button", {name:"Save subscription"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("default safety buffer changed");
  await page.getByRole("button", {name:"Review details"}).click();
  await expect(page.getByRole("region", {name:"Record preview"}).locator('time[datetime="2026-07-03T00:00:00Z"]')).toBeVisible();
  await save(page, "Reviewed default");
  await expect(page.getByText(/72 elapsed hours/)).toBeVisible();
});

test("files and reopens a personal record with the keyboard at mobile width", async ({ page }, testInfo) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url() + (request.postData() ?? "")));
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await expect(page.getByRole("heading", {name:"No subscriptions yet"})).toBeVisible();
  await page.getByRole("link", {name:"+ Add subscription"}).press("Enter");
  await page.getByLabel("Subscription name").fill("Mobile test journal");
  await choose(page, "Currency", "USD");
  const amount = page.getByLabel(/renewal amount/i);
  await amount.fill("0.1234567");
  await page.getByRole("button", {name:"Review details"}).press("Enter");
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAccessibleDescription(/six decimal places/);
  await amount.fill("0");
  await page.getByRole("button", {name:"Review details"}).press("Enter");
  await expect(page.getByRole("heading", {name:"Record preview"})).toBeFocused();
  await page.keyboard.press("Tab");
  const saveButton = page.getByRole("button", {name:"Save subscription"});
  await expect(saveButton).toBeFocused(); await saveButton.press("Enter");
  await expect(page.getByRole("article").getByRole("heading", {name:"Mobile test journal"})).toBeVisible();
  const fragment = new URL(page.url()).hash.slice(1);
  expect(fragment).toMatch(/^[a-f0-9-]{36}$/);
  await page.screenshot({ path:testInfo.outputPath("personal-mobile.png"), fullPage:true });
  await page.reload();
  await expect(page.getByRole("article").getByText("USD 0.00")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await expect(page.getByRole("article").getByText("USD 0.00")).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path:testInfo.outputPath("personal-desktop.png") });
  expect(requests.join("\n")).not.toContain(fragment);
  expect(requests.join("\n")).not.toMatch(/Mobile(%20| )test(%20| )journal/i);
});
