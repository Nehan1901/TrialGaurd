import { expect, test } from "@playwright/test";

test("keeps the Index routes usable across widths, themes and enlarged content", async ({page}, info) => {
  test.setTimeout(90_000);
  await page.goto("/demo/subscriptions");
  const file = await page.getByRole("link", { name: /Northstar/ }).getAttribute("href");
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    for (const theme of ["light","dark"] as const) {
      await page.emulateMedia({colorScheme:theme});
      for (const [name,path] of Object.entries({overview:"/demo",directory:"/demo/subscriptions",file:file!,entry:"/add",settings:"/settings"})) {
        await page.goto(path);
        await expect(page.getByRole("heading",{level:1})).toBeVisible();
        await expect(page.getByText("Opening local files…")).toHaveCount(0);
        if (name === "file") await expect(page.getByRole("article")).toBeVisible();
        const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
        expect(await fits(), name + width + theme).toBe(true);
        if (width === 390 || width === 1440) await page.screenshot({path:info.outputPath(name+"-"+width+"-"+theme+".png")});
        if (width === 1024) {
          await page.evaluate(() => { document.body.style.zoom = "2"; });
          expect(await fits(), name + " at 200%").toBe(true);
        }
      }
    }
  }
});

test("scans and filters growing synthetic directories",async ({page}) => {
  test.setTimeout(90_000);
  await page.goto("/subscriptions");
  await expect(page.getByText("No subscriptions yet")).toBeVisible();
  for (let count=1; count<=30; count++) {
    await page.goto("/add");
    await page.getByLabel("Subscription name").fill("Sample archive " + count);
    await page.getByRole("button",{name:"Review details"}).click();
    await page.getByRole("button",{name:"Save subscription"}).click();
    await expect(page.getByRole("article")).toBeVisible();
    if ([1,15,30].includes(count)) {
      await page.goto("/subscriptions");
      await expect(page.getByText(count + " of " + count + (count === 1 ? " record" : " records"))).toBeVisible();
      await page.getByRole("searchbox").fill("Sample archive " + count);
      await expect(page.getByText("1 of " + count + (count === 1 ? " record" : " records"))).toBeVisible();
    }
  }
});

test("keeps editing, confirmation and activity readable on a narrow dossier", async ({ page }, info) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:"dark"});
  await page.goto("/demo/subscriptions");
  await page.getByRole("link",{name:/Northstar/}).click();
  await page.getByRole("button",{name:"Edit subscription"}).click();
  await expect(page.getByLabel("Subscription name")).toHaveValue(/Northstar/);
  await page.screenshot({path:info.outputPath("edit.png")});
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await page.getByRole("button",{name:"Record cancellation",exact:true}).click();
  await expect(page.getByText("Confirm that you have already cancelled with the provider.")).toBeVisible();
  await page.screenshot({path:info.outputPath("confirmation.png")});
  await page.getByRole("button",{name:"Back",exact:true}).click();
  await page.getByText("Activity and billing history",{exact:true}).click();
  await page.getByText("Subscription created",{exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("activity.png")});
});
