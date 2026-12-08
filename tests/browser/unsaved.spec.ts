import {expect,test} from "@playwright/test";

test("a draft survives navigation, Escape, review and switching workspaces until discarded",async({page},info)=>{
  await page.goto("/add");
  await page.getByLabel("Subscription name").fill("Sample journal");
  await page.getByRole("button",{name:"Review details"}).click();
  const demo = page.getByRole("link",{name:"Explore demo files"});
  await demo.focus();
  await demo.press("Enter");
  const dialog=page.getByRole("dialog",{name:"Discard unsaved changes?"});
  await expect(dialog.getByRole("button",{name:"Keep editing"})).toBeFocused();
  await page.screenshot({path:info.outputPath("discard.png")});
  await page.keyboard.press("Escape");
  await expect(demo).toBeFocused();
  await expect(page.getByLabel("Subscription name")).toHaveValue("Sample journal");
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await dialog.getByRole("button",{name:"Keep editing"}).click();
  await expect(page.getByRole("heading",{name:"Record preview"})).toBeVisible();
  await demo.click();
  await dialog.getByRole("button",{name:"Discard changes"}).click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("pristine, reverted and persisted forms leave immediately",async({page})=>{
  await page.goto("/add");
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page).toHaveURL(/\/subscriptions$/);
  await page.getByRole("link",{name:"+ Add subscription"}).click();
  const name = page.getByLabel("Subscription name");
  await name.fill("Temporary");
  await name.fill("");
  await page.getByRole("link",{name:"Settings",exact:true}).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByLabel("Default safety buffer (hours)").fill("24");
  const exit = page.getByRole("link",{name:"Overview",exact:true});
  await exit.click();
  await page.getByRole("button",{name:"Keep editing"}).click();
  await page.getByRole("button",{name:"Save preferences"}).click();
  await expect(page.getByRole("status")).toContainText("Preferences saved");
  await exit.click();
  await expect(page).toHaveURL(/\/$/);
});

test("cancelling a changed edit keeps the persisted record intact",async({page})=>{
  await page.goto("/demo/subscriptions");
  await page.getByRole("link",{name:/Northstar/}).click();
  await page.getByRole("button",{name:"Edit subscription"}).click();
  await page.getByLabel("Subscription name").fill("Discard this title");
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await page.getByRole("button",{name:"Discard changes"}).click();
  await expect(page.getByRole("article").getByRole("heading")).toContainText("Northstar");
});

test("Back between app entries can be cancelled and resumed without adding history", async ({page})=>{
  await page.goto("/subscriptions");
  await page.getByRole("link",{name:"+ Add subscription"}).click();
  await page.getByLabel("Subscription name").fill("Stay here");
  const length = await page.evaluate(()=>history.length);
  await page.evaluate(()=>history.back());
  await page.getByRole("button",{name:"Keep editing"}).click();
  await expect(page.getByLabel("Subscription name")).toHaveValue("Stay here");
  await page.evaluate(()=>history.back());
  await page.getByRole("button",{name:"Discard changes"}).click();
  await expect(page).toHaveURL(/\/subscriptions$/);
  expect(await page.evaluate(()=>history.length)).toBe(length);
});

test("an amount without a currency points to its picker, and calendar controls explain their purpose",async({page})=>{
  await page.goto("/add");
  await page.getByLabel("Subscription name").fill("Sample");
  await page.getByLabel(/renewal amount/i).fill("7.99");
  await page.getByRole("button",{name:"Review details"}).click();
  const currency = page.getByRole("button",{name:"Currency Unknown"});
  await expect(currency).toBeFocused();
  await expect(currency).toHaveAccessibleDescription("Choose the currency for this amount.");
  const calendar = page.getByRole("button",{name:"Open expected renewal date calendar"});
  await expect(calendar).toHaveAttribute("title","Open expected renewal date calendar");
});
