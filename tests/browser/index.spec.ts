import { expect, test } from "@playwright/test";

test("exposes multiple urgent decisions, detailed facts and a keyboard skip link", async ({ page }) => {
  await page.goto("/demo");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const featured = page.getByRole("article", { name: "Fieldnotes Studio" });
  await expect(featured.getByRole("link", { name: "Review subscription" })).toHaveAttribute("href", /^\/demo\/subscriptions\/file#[\da-f-]+$/);
  const more = page.getByRole("region", { name: "Also coming up" });
  await expect(more.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("USD 36.00")).toBeHidden();
  await page.getByText("Next 7 days", { exact: false }).click();
  await expect(page.getByText("USD 36.00")).toBeVisible();
  await expect(page.getByText("EUR 8.00")).toBeVisible();
  await more.getByRole("link", { name: /Northstar/ }).press("Enter");
  await expect(page).toHaveURL(/\/demo\/subscriptions\/file#/);
  const file = page.getByRole("article");
  await expect(file.getByRole("heading", { name: /International Festival Archive/ })).toBeVisible();
  for (const label of [
    "Recommended action", "Provider cancellation cutoff", "Expected renewal", "Your intent",
    "Cancellation confirmation", "Reminder scheduling",
  ]) {
    await expect(file.getByText(label, { exact: true })).toBeVisible();
  }
});

test("searches 24 files, handles no matches and preserves unknown and zero facts", async ({ page }) => {
  await page.goto("/demo/subscriptions");
  const search = page.getByRole("searchbox");
  await expect(page.getByRole("status")).toHaveText("24 of 24 records");
  await search.fill("international festival");
  await expect(page.getByRole("status")).toHaveText("1 of 24 records");
  await search.fill("absent service");
  await expect(page.getByRole("heading", { name: "No matching subscriptions" })).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("24 of 24 records");
  await search.fill("orbit");
  await page.getByRole("link", { name: /Orbit Reader/ }).click();
  await expect(page.getByText("Price unknown")).toBeVisible();
  await expect(page.getByText("Unknown", { exact: true })).toBeVisible();

  await page.goto("/demo/subscriptions");
  await page.getByRole("link", { name: /Juniper Mail/ }).click();
  await expect(page.getByText("USD 0.00")).toBeVisible();
  await expect(page.getByText("Cadence unknown")).toBeVisible();
  await expect(page.getByText("Unknown", { exact: true })).toHaveCount(3);
});

test("previews an editable draft without sending it or displaying a successful save", async ({ page }) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });

  await page.goto("/add");
  const button = page.getByRole("button", { name: "Review details" });
  const name = page.getByLabel("Subscription name");
  await button.click();
  await expect(name).toBeFocused();
  await name.fill("   ");
  await button.click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter the subscription name." })).toBeVisible();
  await name.fill("Sample Archive");
  await page.getByRole("textbox", { name: /Expected renewal date/ }).fill("2026-12-05");
  await button.click();
  const preview = page.getByRole("region", { name: "Record preview" });
  await expect(preview.getByRole("heading", { name: "Record preview" })).toBeFocused();
  await expect(preview.getByText(/2026-12-05/)).toBeVisible();
  await expect(preview.getByText(/Price unknown/)).toBeVisible();
  await expect(preview.getByText("Unscheduled")).toBeVisible();
  await expect(preview.getByRole("button", {name:"Save subscription"})).toBeVisible();
  await expect(name).toHaveValue("Sample Archive");

  await page.getByRole("button",{name:"Currency Unknown"}).click();
  await page.getByRole("button",{name:/^USD /}).click();
  await page.getByLabel(/renewal amount/i).fill("0.00");
  await expect(preview).toHaveCount(0);
  await button.click();
  await expect(preview.getByText(/USD 0.00/)).toBeVisible();
  page.once("dialog", async dialog => { expect(dialog.type()).toBe("beforeunload"); await dialog.accept(); });
  await page.reload();
  await expect(preview).toHaveCount(0);
  expect(writes).toEqual([]);
});

test("uses the system theme and supports a persistent override with keyboard controls", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/settings");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(32, 43, 34)");
  const system = page.getByRole("radio", { name: "System" });
  await expect(system).toBeChecked();
  await system.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 244, 233)");
  await expect(page.getByRole("link", { name: "Overview" })).toHaveCSS("transition-duration", "0s");
  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 244, 233)");
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 244, 233)");
  await page.getByRole("link", {name:"Settings"}).click();
  await expect(page.getByRole("radio", {name:"Light"})).toBeChecked();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 244, 233)");
});

test("has no page overflow at 320px and preserves a reachable mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  await page.goto("/demo/subscriptions");
  const dossier = await page.getByRole("link", {name:/Northstar/}).getAttribute("href");
  for (const path of ["/demo", "/demo/subscriptions", dossier!, "/add", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      window: window.innerWidth,
      page: document.documentElement.scrollWidth,
    }));
    expect(dimensions.page, path).toBeLessThanOrEqual(dimensions.window);
  }
  await page.getByRole("link", {name:"Subscriptions",exact:true}).click();
  await page.getByRole("link", { name: "+ Add subscription" }).click();
  await expect(page.getByRole("heading", { name: "Add subscription" })).toBeVisible();
});

test("renders both local font files, has no third-party requests and captures preview screens", async ({ page }, testInfo) => {
  const external: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("http://127.0.0.1:3100/")) external.push(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/demo");
  await expect(page.getByRole("article")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => ({
    ui: document.fonts.check('650 16px "Bricolage Grotesque"'),
    editorial: document.fonts.check("550 22px Literata"),
  }))).toEqual({ ui: true, editorial: true });
  const amount = page.getByRole("article").getByText(/USD 12.00/);
  await expect(amount).toHaveCSS("font-family", /Literata/);
  await expect(amount).toHaveCSS("font-variant-numeric", /tabular-nums/);
  await page.screenshot({ path: testInfo.outputPath("desktop-overview.png"), fullPage: true });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: testInfo.outputPath("desktop-dark-overview.png"), fullPage: true });
  await page.emulateMedia({ colorScheme: "light" });

  await page.goto("/demo/subscriptions");
  await expect(page.getByRole("link", {name:/Northstar/})).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("desktop-directory.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  await expect(page.getByRole("article")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath("mobile-overview.png"), fullPage: true });
  await page.goto("/add");
  await page.screenshot({ path: testInfo.outputPath("mobile-add.png"), fullPage: true });
  await page.mouse.move(0, 0);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/demo/subscriptions");
  await page.getByRole("link", {name:/Northstar/}).click();
  await expect(page.getByRole("article")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("mobile-dark-dossier.png"), fullPage: true });
  expect(external).toEqual([]);
});

test("renders a useful 404 for an unknown dossier", async ({ page }) => {
  const response = await page.goto("/subscriptions/no-such-file");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "View subscriptions" })).toBeVisible();
});

test("opens the selected file in view on a touch viewport", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await page.goto(new URL("/demo", baseURL).href);
    await page.getByRole("link", { name: /Northstar/ }).tap();
    const heading = page.getByRole("article").getByRole("heading");
    await expect(heading).toHaveText(/Northstar/);
    await expect(heading).toBeInViewport();
  } finally {
    await page.close();
  }
});

test.describe("when scripts are disabled", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps local files private and the draft non-submittable", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "What’s coming up" })).toBeVisible();
    await page.getByRole("link", { name: "+ Add subscription" }).click();
    await expect(page.getByRole("button", { name: "Review details" })).toBeDisabled();
    const markup = await (await page.request.get("/add")).text();
    expect(markup).toContain("Enable JavaScript to open and save local subscriptions.");
  });
});

test("keeps rendered semantic color pairs above the text and control contrast targets", async ({ page }) => {
  await page.goto("/");
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    const ratios = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      const luminance = (token: string) => {
        const hex = style.getPropertyValue(`--${token}`).trim().slice(1);
        const linear = hex.match(/../g)!.map((channel) => {
          const srgb = parseInt(channel, 16) / 255;
          return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
      };

      return ["canvas", "surface", "tint"].flatMap((background) => {
        return ["ink", "muted", "urgent", "accent", "line", "focus"].map((foreground) => {
          const a = luminance(foreground);
          const b = luminance(background);
          return {
            pair: `${foreground} on ${background}`,
            ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
            target: ["line", "focus"].includes(foreground) ? 3 : 4.5,
          };
        });
      });
    });
    for (const { pair, ratio, target } of ratios) {
      expect(ratio, `${colorScheme} ${pair}`).toBeGreaterThanOrEqual(target);
    }
  }
});
